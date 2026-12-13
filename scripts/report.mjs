// Checks the recorded evidence against Horizon. Needs no keys and changes nothing:
// run `node report.mjs` to verify the published evidence yourself. demo.mjs uses
// writeReport() to regenerate evidence/testnet/README.md after a run.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Networks, TransactionBuilder, xdr } from '@stellar/stellar-sdk';

const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const EXPLORER = 'https://stellar.expert/explorer/testnet';
const DIR = new URL('../evidence/testnet/', import.meta.url);
// Horizon's result code, and the name the ledger result decodes to.
export const RESULT_NAMES = { op_not_authorized: 'not_authorized', op_under_dest_min: 'under_destmin' };

/** The per-operation results of a failed transaction, as recorded on the ledger. */
export function operationResults(resultXdr) {
  const decoded = JSON.parse(JSON.stringify(xdr.TransactionResult.fromXDR(resultXdr, 'base64'), (_, v) => (typeof v === 'bigint' ? String(v) : v)));
  return (decoded.result.tx_failed ?? []).flatMap((op) => Object.values(op.op_inner ?? {}));
}

const load = (name) => JSON.parse(readFileSync(new URL(name, DIR), 'utf8'));

/** What each row claims: the transaction's source and its operations, in order. */
function expectedTransactions(a) {
  const ASSET = `TRVDEMO:${a.assetIssuer}`;
  const TNGN = `TNGN:${a.ngnIssuer}`;
  const op = (type, source, fields = {}) => ({ type, source, ...fields });
  const tx = (source, ...operations) => ({ source, operations });

  const created = (destination, startingBalance) =>
    tx(a.treasury, op('createAccount', a.treasury, { destination, startingBalance }));
  const multisig = (account, setFlags) => tx(
    account,
    ...(setFlags ? [op('setOptions', account, { setFlags })] : []),
    ...[1, 2, 3].map(() => op('setOptions', account, { signerWeight: 1 })),
    op('setOptions', account, { masterWeight: 1, lowThreshold: 2, medThreshold: 2, highThreshold: 3 }),
  );
  const onboarded = (investor) => tx(
    a.sponsor,
    op('beginSponsoringFutureReserves', a.sponsor, { sponsoredId: investor }),
    op('createAccount', a.sponsor, { destination: investor, startingBalance: 0 }),
    op('changeTrust', investor, { line: ASSET }),
    op('endSponsoringFutureReserves', investor),
  );
  const approved = (issuer, trustor, asset) =>
    tx(issuer, op('setTrustLineFlags', issuer, { trustor, asset, authorized: true }));
  const trusted = (line) => tx(a.distribution, op('changeTrust', a.distribution, { line }));
  const paid = (source, destination, amount) =>
    tx(source, op('payment', source, { destination, asset: ASSET, amount }));
  const transfer = (destination) =>
    tx(a.sponsor, op('payment', a.investorA, { destination, asset: ASSET, amount: 5 }));
  const settlement = (destMin) => tx(
    a.settlementChannel,
    op('beginSponsoringFutureReserves', a.sponsor, { sponsoredId: a.investorA }),
    op('changeTrust', a.investorA, { line: TNGN }),
    op('endSponsoringFutureReserves', a.investorA),
    op('setTrustLineFlags', a.ngnIssuer, { trustor: a.investorA, asset: TNGN, authorized: true }),
    op('payment', a.ngnIssuer, { destination: a.investorA, asset: TNGN, amount: 10000 }),
    op('pathPaymentStrictSend', a.investorA, {
      sendAsset: TNGN, sendAmount: 10000, destination: a.investorA, destAsset: ASSET, destMin,
    }),
    op('changeTrust', a.investorA, { line: TNGN, limit: 0 }),
  );

  return {
    'Sponsor: account created': created(a.sponsor, 200),
    'Asset issuer: account created': created(a.assetIssuer, 10),
    'Distribution: account created': created(a.distribution, 10),
    'NGN issuer: account created': created(a.ngnIssuer, 10),
    'Settlement channel: account created': created(a.settlementChannel, 10),
    'Asset issuer: authorization flags and multisignature thresholds': multisig(a.assetIssuer, 11),
    'NGN issuer: authorization flags and multisignature thresholds': multisig(a.ngnIssuer, 3),
    'Distribution: multisignature thresholds': multisig(a.distribution),
    'Sponsor: multisignature thresholds': multisig(a.sponsor),
    'Investor A: sponsored account and TRVDEMO trustline': onboarded(a.investorA),
    'Investor A: approved to hold TRVDEMO': approved(a.assetIssuer, a.investorA, ASSET),
    'Investor B: sponsored account and TRVDEMO trustline': onboarded(a.investorB),
    'Investor B: approved to hold TRVDEMO': approved(a.assetIssuer, a.investorB, ASSET),
    'Unapproved investor: sponsored account and TRVDEMO trustline': onboarded(a.investorNotApproved),
    'Distribution: TRVDEMO trustline': trusted(ASSET),
    'Distribution: TNGN trustline': trusted(TNGN),
    'Distribution: authorized for TRVDEMO': approved(a.assetIssuer, a.distribution, ASSET),
    'Distribution: authorized for TNGN': approved(a.ngnIssuer, a.distribution, TNGN),
    'Issuance: 1000 TRVDEMO to distribution': paid(a.assetIssuer, a.distribution, 1000),
    'Primary offer: TRVDEMO for TNGN on the Stellar DEX':
      tx(a.distribution, op('manageSellOffer', a.distribution, { selling: ASSET, buying: TNGN, amount: 500, price: 1000 })),
    'Distribution: 20 TRVDEMO to investor A': paid(a.distribution, a.investorA, 20),
    'Permitted transfer: investor A to approved investor B': transfer(a.investorB),
    'Rejected transfer: investor A to an investor who is not approved': transfer(a.investorNotApproved),
    'Clawback: issuer recovers 1 TRVDEMO from investor B':
      tx(a.assetIssuer, op('clawback', a.assetIssuer, { from: a.investorB, asset: ASSET, amount: 1 })),
    'Settlement: mint TNGN, cross the DEX order, remove the trustline': settlement(10),
    'Unfilled order: whole settlement rejected, no TNGN minted': settlement(1000000),
  };
}

const REJECTIONS = {
  'Rejected transfer: investor A to an investor who is not approved': 'op_not_authorized',
  'Unfilled order: whole settlement rejected, no TNGN minted': 'op_under_dest_min',
};

/** One decoded operation field, in the same form as the expected value. */
function field(operation, name, wanted) {
  if (name === 'signerWeight') return Number(operation.signer?.weight);
  if (name === 'authorized') return operation.flags?.authorized;
  const value = operation[name];
  if (value === undefined) return undefined;
  return typeof wanted === 'number' ? Number(value) : String(value);
}

function assertClaim(label, envelopeXdr, hash, claim) {
  const tx = TransactionBuilder.fromXDR(envelopeXdr, Networks.TESTNET);
  if (Buffer.from(tx.hash()).toString('hex') !== hash) throw new Error(`${label}: envelope does not match the hash`);
  if (tx.source !== claim.source) throw new Error(`${label}: unexpected transaction source ${tx.source}`);
  if (tx.operations.length !== claim.operations.length) throw new Error(`${label}: unexpected number of operations`);
  claim.operations.forEach(({ source, ...wanted }, i) => {
    const operation = tx.operations[i];
    if ((operation.source ?? tx.source) !== source) throw new Error(`${label}: operation ${i + 1} has the wrong source`);
    for (const [name, value] of Object.entries(wanted)) {
      if (field(operation, name, value) !== value) throw new Error(`${label}: operation ${i + 1} has the wrong ${name}`);
    }
  });
}

/** Throws unless the evidence is complete and every row is what it says. Returns the README text. */
async function verify() {
  const { accounts, assets } = load('accounts.json');
  const transactions = load('transactions.json');
  const claims = expectedTransactions(accounts);

  const issuers = { TRVDEMO: accounts.assetIssuer, TNGN: accounts.ngnIssuer };
  if (assets.length !== 2 || assets.some((a) => issuers[a.code] !== a.issuer)) {
    throw new Error('the listed assets do not belong to the listed issuer accounts');
  }
  const labels = transactions.map((t) => t.label);
  const missing = Object.keys(claims).filter((label) => !labels.includes(label));
  if (missing.length) throw new Error(`evidence is incomplete, missing: ${missing.join('; ')}`);
  if (labels.length !== Object.keys(claims).length) throw new Error('evidence has duplicate or unknown rows');

  for (const entry of transactions) {
    const rejection = REJECTIONS[entry.label];
    if (entry.successful !== !rejection || entry.result !== (rejection ?? 'success')) {
      throw new Error(`${entry.label}: recorded result is not the expected one`);
    }
    const response = await fetch(`${HORIZON_URL}/transactions/${entry.hash}`);
    if (!response.ok) throw new Error(`${entry.label}: Horizon returned ${response.status} for ${entry.hash}`);
    const onLedger = await response.json();
    if (onLedger.successful !== entry.successful) throw new Error(`${entry.label}: ledger result differs from the record`);
    if (rejection && !operationResults(onLedger.result_xdr).includes(RESULT_NAMES[rejection])) {
      throw new Error(`${entry.label}: the ledger did not reject it with ${rejection}`);
    }
    assertClaim(entry.label, onLedger.envelope_xdr, entry.hash, claims[entry.label]);
  }

  const lines = [
    '# Stellar Testnet evidence',
    '',
    '**Proof of concept on Testnet with test assets.** These transactions were produced by the scripts in [`scripts/`](../../scripts/), not by the Trovotech applications, and nothing here is on mainnet. Naira payments are simulated. Testnet is reset periodically, after which these links stop resolving.',
    '',
    '## Assets',
    '',
    '| Code | Issuer |',
    '|---|---|',
    ...assets.map((a) => `| \`${a.code}\` | [\`${a.issuer}\`](${EXPLORER}/asset/${a.code}-${a.issuer}) |`),
    '',
    '## Accounts',
    '',
    '| Role | Account |',
    '|---|---|',
    ...Object.entries(accounts).map(([role, id]) => `| ${role} | [\`${id}\`](${EXPLORER}/account/${id}) |`),
    '',
    '## Transactions',
    '',
    'A "rejected" row is a transaction the network included in a ledger and refused, with the result code shown.',
    '',
    '| What it shows | Result | Transaction |',
    '|---|---|---|',
    ...transactions.map(
      (t) => `| ${t.label} | ${t.successful ? 'success' : `rejected (\`${t.result}\`)`} | [\`${t.hash.slice(0, 12)}…\`](${EXPLORER}/tx/${t.hash}) |`,
    ),
    '',
  ];
  return { text: lines.join('\n'), count: transactions.length };
}

export async function writeReport() {
  const { text, count } = await verify();
  writeFileSync(new URL('README.md', DIR), text);
  console.log(`verified ${count} transactions on Horizon`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { text, count } = await verify();
  if (readFileSync(new URL('README.md', DIR), 'utf8') !== text) {
    throw new Error('evidence/testnet/README.md differs from the verified records');
  }
  console.log(`verified ${count} transactions on Horizon`);
}

// Checks every recorded transaction against Horizon and writes evidence/testnet/README.md.
// Needs no keys: run `node report.mjs` to verify the published evidence yourself.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { xdr } from '@stellar/stellar-sdk';

const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const EXPLORER = 'https://stellar.expert/explorer/testnet';
const DIR = new URL('../evidence/testnet/', import.meta.url);
// Horizon's result code, and the name the ledger result decodes to.
const RESULT_NAMES = { op_not_authorized: 'not_authorized', op_under_dest_min: 'under_destmin' };

/** The per-operation results of a failed transaction, as recorded on the ledger. */
function operationResults(resultXdr) {
  const decoded = JSON.parse(JSON.stringify(xdr.TransactionResult.fromXDR(resultXdr, 'base64'), (_, v) => (typeof v === 'bigint' ? String(v) : v)));
  return (decoded.result.tx_failed ?? []).flatMap((op) => Object.values(op.op_inner ?? {}));
}

const load = (name) => JSON.parse(readFileSync(new URL(name, DIR), 'utf8'));

export async function writeReport() {
  const { accounts, assets } = load('accounts.json');
  const transactions = load('transactions.json');

  for (const entry of transactions) {
    const response = await fetch(`${HORIZON_URL}/transactions/${entry.hash}`);
    if (!response.ok) throw new Error(`${entry.label}: Horizon returned ${response.status} for ${entry.hash}`);
    const onLedger = await response.json();
    if (onLedger.successful !== entry.successful) throw new Error(`${entry.label}: ledger result differs from the record`);
    if (!entry.successful && !operationResults(onLedger.result_xdr).includes(RESULT_NAMES[entry.result])) {
      throw new Error(`${entry.label}: the ledger did not reject it with ${entry.result}`);
    }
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
  writeFileSync(new URL('README.md', DIR), lines.join('\n'));
  console.log(`verified ${transactions.length} transactions on Horizon`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await writeReport();

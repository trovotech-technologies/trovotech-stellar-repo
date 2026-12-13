// Runs the Stellar Testnet proof of concept from start to finish:
// accounts and multisignature, permissioned asset issuance, and naira settlement.
// Safe to re-run: existing accounts, flags, trustlines and offers are reused.
import { AuthClawbackEnabledFlag, AuthRequiredFlag, AuthRevocableFlag } from '@stellar/stellar-sdk';
import {
  Asset, Operation, accountExists, build, keypair, multisig, server, startEvidence, submit, two,
} from './lib.mjs';
import { writeReport } from './report.mjs';

const treasury = keypair('TREASURY', 'Funds the other Testnet accounts');
const sponsor = multisig('SPONSOR', 'Pays reserves so new investors need no XLM');
const issuer = multisig('ASSET_ISSUER', 'Issues the test real-world asset');
const distribution = multisig('DISTRIBUTION', 'Holds and sells the issued asset');
const ngnIssuer = multisig('NGN_ISSUER', 'Mints the internal NGN settlement token');
const channel = keypair('SETTLEMENT_CHANNEL', 'Source account reserved for one pending settlement transaction');
const investorA = keypair('INVESTOR_A', 'Approved investor');
const investorB = keypair('INVESTOR_B', 'Approved investor');
const investorBlocked = keypair('INVESTOR_BLOCKED', 'Investor who has not been approved');

const ASSET = new Asset('TRVDEMO', issuer.master.publicKey());
const TNGN = new Asset('TNGN', ngnIssuer.master.publicKey());
const PRICE_NGN = '1000'; // test price of one TRVDEMO unit
const ORDER_NGN = '10000';

const pub = (kp) => kp.publicKey();

async function ensureTreasury() {
  if (await accountExists(pub(treasury))) return;
  const response = await fetch(`https://friendbot.stellar.org?addr=${pub(treasury)}`);
  if (!response.ok) throw new Error(`friendbot failed: ${response.status}`);
}

async function createAccount(kp, name, startingBalance) {
  if (await accountExists(pub(kp))) return;
  const tx = await build(pub(treasury), [Operation.createAccount({ destination: pub(kp), startingBalance })]);
  await submit(tx, [treasury], { label: `${name}: account created` });
}

/** 2 of 4 keys for payments and authorizations; 3 of 4 to change signers or flags. */
async function makeMultisig(role, name, flags) {
  const account = await server.loadAccount(pub(role.master));
  if (account.signers.length > 1) return;
  const operations = [];
  if (flags) operations.push(Operation.setOptions({ setFlags: flags }));
  for (const signer of role.signers) {
    operations.push(Operation.setOptions({ signer: { ed25519PublicKey: pub(signer), weight: 1 } }));
  }
  operations.push(Operation.setOptions({ masterWeight: 1, lowThreshold: 2, medThreshold: 2, highThreshold: 3 }));
  await submit(await build(pub(role.master), operations), [role.master], {
    label: `${name}: ${flags ? 'authorization flags and ' : ''}multisignature thresholds`,
  });
}

/** Creates an investor with no XLM at all: the sponsor carries the reserves. */
async function onboardInvestor(investor, name, { approved }) {
  if (!(await accountExists(pub(investor)))) {
    const tx = await build(pub(sponsor.master), [
      Operation.beginSponsoringFutureReserves({ sponsoredId: pub(investor) }),
      Operation.createAccount({ destination: pub(investor), startingBalance: '0' }),
      Operation.changeTrust({ asset: ASSET, source: pub(investor) }),
      Operation.endSponsoringFutureReserves({ source: pub(investor) }),
    ]);
    await submit(tx, [...two(sponsor), investor], { label: `${name}: sponsored account and ${ASSET.code} trustline` });
  }
  if (approved) await authorize(pub(investor), ASSET, issuer, `${name}: approved to hold ${ASSET.code}`);
}

async function balanceOf(publicKey, asset) {
  const account = await server.loadAccount(publicKey);
  return account.balances.find((b) => b.asset_code === asset.code && b.asset_issuer === asset.issuer);
}

async function authorize(trustor, asset, assetIssuer, label) {
  if ((await balanceOf(trustor, asset))?.is_authorized) return;
  const tx = await build(pub(assetIssuer.master), [
    Operation.setTrustLineFlags({ trustor, asset, flags: { authorized: true } }),
  ]);
  await submit(tx, two(assetIssuer), { label });
}

async function setUpDistribution() {
  const lines = [ASSET, TNGN];
  for (const asset of lines) {
    if (await balanceOf(pub(distribution.master), asset)) continue;
    const tx = await build(pub(distribution.master), [Operation.changeTrust({ asset })]);
    await submit(tx, two(distribution), { label: `Distribution: ${asset.code} trustline` });
  }
  await authorize(pub(distribution.master), ASSET, issuer, `Distribution: authorized for ${ASSET.code}`);
  await authorize(pub(distribution.master), TNGN, ngnIssuer, 'Distribution: authorized for TNGN');

  if (Number((await balanceOf(pub(distribution.master), ASSET)).balance) === 0) {
    const tx = await build(pub(issuer.master), [
      Operation.payment({ destination: pub(distribution.master), asset: ASSET, amount: '1000' }),
    ]);
    await submit(tx, two(issuer), { label: `Issuance: 1000 ${ASSET.code} to distribution` });
  }

  const offers = await server.offers().forAccount(pub(distribution.master)).call();
  if (offers.records.length === 0) {
    const tx = await build(pub(distribution.master), [
      Operation.manageSellOffer({ selling: ASSET, buying: TNGN, amount: '500', price: PRICE_NGN }),
    ]);
    await submit(tx, two(distribution), { label: `Primary offer: ${ASSET.code} for TNGN on the Stellar DEX` });
  }
}

async function transferControls() {
  // Give investor A units to transfer.
  if (Number((await balanceOf(pub(investorA), ASSET)).balance) < 20) {
    const tx = await build(pub(distribution.master), [
      Operation.payment({ destination: pub(investorA), asset: ASSET, amount: '20' }),
    ]);
    await submit(tx, two(distribution), { label: `Distribution: 20 ${ASSET.code} to investor A` });
  }

  // The investor has no XLM, so a sponsor key pays the fee as transaction source.
  const transfer = (destination) => build(pub(sponsor.master), [
    Operation.payment({ source: pub(investorA), destination, asset: ASSET, amount: '5' }),
  ]);
  await submit(await transfer(pub(investorB)), [...two(sponsor), investorA], {
    label: 'Permitted transfer: investor A to approved investor B',
  });
  await submit(await transfer(pub(investorBlocked)), [...two(sponsor), investorA], {
    label: 'Rejected transfer: investor A to an investor who is not approved',
    expectFailure: 'op_not_authorized',
  });

  const clawback = await build(pub(issuer.master), [
    Operation.clawback({ from: pub(investorB), asset: ASSET, amount: '1' }),
  ]);
  await submit(clawback, two(issuer), { label: `Clawback: issuer recovers 1 ${ASSET.code} from investor B` });
}

/**
 * One atomic transaction: temporary TNGN trustline, mint against a (simulated)
 * confirmed naira payment, cross the order on the DEX, remove the trustline.
 */
async function settlement(minimumUnits, options) {
  const tx = await build(pub(channel), [
    Operation.beginSponsoringFutureReserves({ source: pub(sponsor.master), sponsoredId: pub(investorA) }),
    Operation.changeTrust({ source: pub(investorA), asset: TNGN }),
    Operation.endSponsoringFutureReserves({ source: pub(investorA) }),
    Operation.setTrustLineFlags({ source: pub(ngnIssuer.master), trustor: pub(investorA), asset: TNGN, flags: { authorized: true } }),
    Operation.payment({ source: pub(ngnIssuer.master), destination: pub(investorA), asset: TNGN, amount: ORDER_NGN }),
    Operation.pathPaymentStrictSend({
      source: pub(investorA), sendAsset: TNGN, sendAmount: ORDER_NGN,
      destination: pub(investorA), destAsset: ASSET, destMin: minimumUnits,
    }),
    Operation.changeTrust({ source: pub(investorA), asset: TNGN, limit: '0' }),
  ], { timeout: 600 });

  // The investor signs when placing the order; the platform signs after payment.
  tx.sign(investorA);
  return submit(tx, [channel, ...two(sponsor), ...two(ngnIssuer)], options);
}

async function main() {
  await startEvidence(
    {
      treasury: pub(treasury),
      sponsor: pub(sponsor.master),
      assetIssuer: pub(issuer.master),
      distribution: pub(distribution.master),
      ngnIssuer: pub(ngnIssuer.master),
      settlementChannel: pub(channel),
      investorA: pub(investorA),
      investorB: pub(investorB),
      investorNotApproved: pub(investorBlocked),
    },
    [ASSET, TNGN].map((a) => ({ code: a.code, issuer: a.issuer })),
  );

  await ensureTreasury();
  await createAccount(sponsor.master, 'Sponsor', '200');
  await createAccount(issuer.master, 'Asset issuer', '10');
  await createAccount(distribution.master, 'Distribution', '10');
  await createAccount(ngnIssuer.master, 'NGN issuer', '10');
  await createAccount(channel, 'Settlement channel', '10');

  // Flags go on before any trustline exists, so every holder is subject to them.
  await makeMultisig(issuer, 'Asset issuer', AuthRequiredFlag | AuthRevocableFlag | AuthClawbackEnabledFlag);
  await makeMultisig(ngnIssuer, 'NGN issuer', AuthRequiredFlag | AuthRevocableFlag);
  await makeMultisig(distribution, 'Distribution');
  await makeMultisig(sponsor, 'Sponsor');

  await onboardInvestor(investorA, 'Investor A', { approved: true });
  await onboardInvestor(investorB, 'Investor B', { approved: true });
  await onboardInvestor(investorBlocked, 'Unapproved investor', { approved: false });

  await setUpDistribution();
  await transferControls();

  // Check the order book before "accepting payment".
  const book = await server.strictSendPaths(TNGN, ORDER_NGN, [ASSET]).call();
  const minimumUnits = Number(ORDER_NGN) / Number(PRICE_NGN);
  if (!book.records.some((path) => Number(path.destination_amount) >= minimumUnits)) {
    throw new Error('order book cannot fill the order; payment would not be accepted');
  }

  await settlement(String(minimumUnits), {
    label: 'Settlement: mint TNGN, cross the DEX order, remove the trustline',
  });
  await settlement('1000000', {
    label: 'Unfilled order: whole settlement rejected, no TNGN minted',
    expectFailure: 'op_under_dest_min',
  });
  if (await balanceOf(pub(investorA), TNGN)) throw new Error('investor A still has a TNGN trustline');

  await writeReport();
}

await main();

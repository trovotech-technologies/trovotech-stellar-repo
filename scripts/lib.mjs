// Shared helpers for the Stellar Testnet proof-of-concept scripts.
// Testnet only: the network is fixed below and cannot be changed by configuration.
import { appendFileSync, chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Asset, BASE_FEE, Horizon, Keypair, Networks, Operation, TransactionBuilder } from '@stellar/stellar-sdk';
import { operationResults, RESULT_NAMES } from './report.mjs';

export const HORIZON_URL = 'https://horizon-testnet.stellar.org';
export const PASSPHRASE = Networks.TESTNET;
export const server = new Horizon.Server(HORIZON_URL);

const KEYS_FILE = process.env.STELLAR_KEYS_FILE;
if (!KEYS_FILE) {
  throw new Error('Set STELLAR_KEYS_FILE to a file outside this repository. Secrets are read from and written to it.');
}

const REPO_ROOT = realpathSync.native(join(dirname(fileURLToPath(import.meta.url)), '..'));
const EVIDENCE_DIR = join(REPO_ROOT, 'evidence', 'testnet');

/** Refuses a keys file anywhere inside this public repository, so it cannot be committed. */
function assertOutsideRepo(file) {
  const path = resolve(file);
  // A link to a file that does not exist yet would be followed on first write.
  if (!existsSync(path) && lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error(`STELLAR_KEYS_FILE is a broken link: ${path}. Point it at a real path outside this repository.`);
  }
  const real = existsSync(path)
    ? realpathSync.native(path)
    : join(realpathSync.native(dirname(path)), basename(path));
  const fromRoot = relative(REPO_ROOT, real);
  if (fromRoot !== '..' && !fromRoot.startsWith(`..${sep}`) && !isAbsolute(fromRoot)) {
    throw new Error(`STELLAR_KEYS_FILE resolves to ${real}, inside this repository. Choose a path outside it.`);
  }
}
assertOutsideRepo(KEYS_FILE);

function readKeys() {
  if (!existsSync(KEYS_FILE)) return {};
  const keys = {};
  for (const line of readFileSync(KEYS_FILE, 'utf8').split('\n')) {
    const match = /^\s*([A-Z0-9_]+)_SECRET\s*=\s*(S[A-Z2-7]{55})\s*$/.exec(line);
    if (match) keys[match[1]] = match[2];
  }
  return keys;
}

/** Returns the keypair called `name`, generating and storing it on first use. */
export function keypair(name, purpose) {
  const secret = readKeys()[name];
  if (secret) return Keypair.fromSecret(secret);
  const kp = Keypair.random();
  appendFileSync(KEYS_FILE, `\n# ${purpose}\n${name}_PUBLIC=${kp.publicKey()}\n${name}_SECRET=${kp.secret()}\n`, { mode: 0o600 });
  chmodSync(KEYS_FILE, 0o600);
  return kp;
}

/** A keypair plus `count` extra signers, for the multisignature roles. */
export function multisig(name, purpose, count = 3) {
  return {
    master: keypair(name, purpose),
    signers: Array.from({ length: count }, (_, i) => keypair(`${name}_SIGNER_${i + 1}`, `Extra signer ${i + 1} for ${name}`)),
  };
}

/** The keys needed for routine operations: two of the four. */
export const two = (role) => [role.master, role.signers[0]];

export async function accountExists(publicKey) {
  try {
    await server.loadAccount(publicKey);
    return true;
  } catch (error) {
    if (error?.response?.status === 404) return false;
    throw error;
  }
}

export async function build(source, operations, { timeout = 180 } = {}) {
  const account = await server.loadAccount(source);
  const builder = new TransactionBuilder(account, { fee: String(Number(BASE_FEE) * 100), networkPassphrase: PASSPHRASE });
  for (const operation of operations) builder.addOperation(operation);
  return builder.setTimeout(timeout).build();
}

const onLedger = (hash) => server.transactions().transaction(hash).call();

/** The transaction as the ledger has it, or null if Horizon does not know the hash. */
async function findTransaction(hash, attempts = 1) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await onLedger(hash);
    } catch (error) {
      if (error?.response?.status !== 404) throw error;
      if (attempt >= attempts) return null;
      await new Promise((done) => setTimeout(done, 5000));
    }
  }
}

/**
 * Signs and submits. With `expectFailure`, the transaction must be included in a
 * ledger and fail with that operation result code, which is what gives a public
 * proof that the network itself rejected it.
 */
export async function submit(tx, signers, { label, expectFailure } = {}) {
  tx.sign(...signers);
  const hash = Buffer.from(tx.hash()).toString('hex');
  try {
    await server.submitTransaction(tx);
  } catch (error) {
    let codes = error?.response?.data?.extras?.result_codes;
    // No result codes means the answer was lost, for example a timeout. The
    // transaction may still have been applied, so ask the ledger.
    const applied = codes ? null : await findTransaction(hash, 6).catch(() => null);
    if (applied?.successful) {
      if (expectFailure) throw new Error(`${label} succeeded but should have failed with ${expectFailure}`);
      if (label) record({ label, hash, successful: true, result: 'success' });
      return hash;
    }
    if (applied && expectFailure && operationResults(applied.result_xdr).includes(RESULT_NAMES[expectFailure])) {
      codes = { operations: [expectFailure] };
    }
    if (expectFailure && codes?.operations?.includes(expectFailure)) {
      record({ label, hash, successful: false, result: expectFailure });
      return hash;
    }
    throw new Error(`${label ?? 'transaction'} failed: ${JSON.stringify(codes ?? error.message)}`);
  }
  if (expectFailure) throw new Error(`${label} succeeded but should have failed with ${expectFailure}`);
  if (label) record({ label, hash, successful: true, result: 'success' });
  return hash;
}

function readJson(name, fallback) {
  const file = join(EVIDENCE_DIR, name);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback;
}

function writeJson(name, value) {
  mkdirSync(EVIDENCE_DIR, { recursive: true });
  writeFileSync(join(EVIDENCE_DIR, name), `${JSON.stringify(value, null, 2)}\n`);
}

/** Records one transaction in the public evidence file. A later run replaces the same label. */
export function record(entry) {
  const entries = readJson('transactions.json', []).filter((e) => e.label !== entry.label);
  writeJson('transactions.json', [...entries, entry]);
  console.log(`${entry.successful ? 'ok      ' : 'rejected'} ${entry.label}  ${entry.hash}`);
}

/**
 * Records which accounts the evidence belongs to. Call before the first
 * transaction: if the accounts differ from the recorded ones, or Testnet has
 * been reset since, the old transactions are dropped so two runs are never mixed.
 */
export async function startEvidence(accounts, assets) {
  const next = { network: PASSPHRASE, horizon: HORIZON_URL, accounts, assets };
  const [first] = readJson('transactions.json', []);
  const stale = JSON.stringify(readJson('accounts.json', null)) !== JSON.stringify(next)
    || (first !== undefined && (await findTransaction(first.hash)) === null);
  if (stale) writeJson('transactions.json', []);
  writeJson('accounts.json', next);
}

export { Asset, Operation, Keypair };

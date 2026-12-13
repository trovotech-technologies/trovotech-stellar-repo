# Stellar Testnet proof of concept

Scripts that exercise, on Testnet with test assets, the ledger behaviour described in [`ARCHITECTURE.md`](../ARCHITECTURE.md). They are not the Trovotech applications, and naira payments are simulated. Results are in [`evidence/testnet/`](../evidence/testnet/).

## Verify the published evidence (no keys needed)

```sh
cd scripts && npm ci && npm run verify
```

Verification checks that every row is present and that each transaction has the accounts and operations it describes. It changes no files. Node 22.12 or later is required.

## Run it yourself

```sh
cd scripts && npm ci
STELLAR_KEYS_FILE=/path/outside/this/repo/testnet-keys.txt npm run demo
```

Missing keys are generated and written to that file, and the funding account is filled by Friendbot. Running it replaces the files in `evidence/testnet/` with your own accounts. The network is fixed to Testnet.

## What it covers

| Area | Behaviour |
|---|---|
| Permissioned issuance | `AUTH_REQUIRED`, `AUTH_REVOCABLE` and clawback; a transfer to an unapproved investor is rejected by the ledger |
| Key control | Issuer, distribution and sponsor accounts need 2 of 4 keys to move assets and 3 of 4 to change signers |
| Onboarding | Investor accounts hold no XLM; the sponsor carries their reserves |
| Naira settlement | One transaction adds a temporary `TNGN` trustline, mints, crosses the DEX order and removes the trustline |

## Design notes from building it

- **Unfilled orders.** The settlement is one atomic transaction, so if the order cannot be filled nothing is minted. There is nothing to burn; only the naira needs refunding.
- **Signing ahead of payment.** The investor signs when placing the order, so the transaction needs a source account whose sequence number nothing else consumes until payment arrives. The script uses a dedicated channel account; a platform needs one per pending order.
- **Expiry.** The pre-signed transaction is valid for 10 minutes. If payment is confirmed later, the network rejects it (`tx_too_late`) and the investor has to sign again, so a platform must set this time bound to match its payment window.
- **Temporary trustline.** `TNGN` also requires authorization, granted inside the settlement transaction, so no one can hold it unless the issuer signs.
- **Scope.** The settlement script signs every role from one machine. In a platform, signing is split across the signing vault and the investor's wallet. Anchor Platform and Disbursement Platform are not deployed yet.

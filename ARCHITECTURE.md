# Architecture

Public summary of Trovotech's target architecture on Stellar. Status: **design for a pre-launch platform; Stellar integration is in development.**

## 1. Starting point: Bantu

Trovotech's production platform runs on Bantu, a Stellar-derived blockchain that reuses Stellar's core design: the transaction model, native asset architecture, XDR encoding, Ed25519 signing and Stellar-compatible SDKs. Because of this, the work is an **integration and migration**, not a rebuild: account models, signing flows and asset semantics carry over largely unchanged. What changes is the ledger that transactions settle on, the network services behind each product, and the Stellar Ecosystem Proposals (SEPs) implemented.

## 2. Target architecture

```mermaid
flowchart TD
  subgraph Client["Client layer"]
    A["Trovo App (investor wallet, issuer tools)"]
    M["Trovo Manager (issuer / institutional console)"]
    P["TrovoP2P (secondary transfers)"]
    W["External Stellar wallets via Stellar Wallets Kit"]
  end
  subgraph Integration["Trovotech integration layer"]
    O["Stellar SDK client, transaction orchestration, monitoring, reconciliation, signing vault"]
  end
  subgraph Services["Stellar network services"]
    AP["Anchor Platform (SEP-10 / 12 / 24)"]
    SDP["Stellar Disbursement Platform"]
    CT["Confidential Token contracts (optional, testnet preview)"]
  end
  L["Stellar ledger (accounts, trustlines, native assets, Horizon API)"]
  A --> O
  M --> O
  P --> O
  W --> A
  O --> AP
  O --> SDP
  O -.-> CT
  AP --> L
  SDP --> L
  CT -.-> L
  O --> L
```

## 3. Components

| Function | Stellar building block | What it does |
|---|---|---|
| Non-custodial wallet | Stellar accounts, Ed25519 signing, trustlines | Account creation, balances, trustlines and transaction signing in Trovo App |
| Wallet connection | **Stellar Wallets Kit** | Investors connect an existing Stellar wallet (for example Freighter, xBull, LOBSTR; final list depends on the kit) and sign trustline, transfer and SEP-10 transactions with keys they control |
| RWA issuance and registry | Native asset issuance, `AUTH_REQUIRED`, `AUTH_REVOCABLE`, clawback | Issues tokenized real-world asset interests and enforces investor eligibility |
| Fiat and NGN rails | **Anchor Platform** (SEP-10, SEP-12 KYC, SEP-24) | Naira funding of purchases; confirmed payment triggers minting of the internal NGN settlement token |
| Bulk distributions | **Stellar Disbursement Platform** | Dividend, coupon and redemption payouts in public stablecoins as they become available in each jurisdiction (batching, retries, status tracking). At launch, naira distributions are paid through Trovotech's banking partners and reconciled against onchain records |
| Institutional privacy (optional) | OpenZeppelin Confidential Token | Confidential balances and transfers with auditor-registry disclosure |
| Monitoring | Horizon API, Stellar SDK | Submission, polling, reconciliation, reporting |
| Onboarding | Sponsored account creation and fee management | New investors do not need to hold XLM to start |

## 4. NGN settlement token

Trovotech uses an **internal NGN settlement token on Stellar** as a transaction instrument. It is not a stablecoin offered to investors.

1. An investor chooses an asset to buy. **Before the naira payment is accepted, the order book is checked** so that the order can be filled once payment arrives.
2. The investor pays in naira through the Anchor Platform (SEP-24).
3. When the payment is confirmed, the token is **minted**, only against confirmed naira received.
4. A single transaction on the investor's account **adds a temporary trustline** to the token, **crosses the order on the Stellar DEX**, delivers the asset to the investor's wallet, and **removes the trustline**, so the investor's wallet cannot hold the token.
5. If the order is not filled for any reason, the naira is **refunded** and any token already minted is **burned**. Where the mint is part of the settlement transaction itself, as in the [Testnet proof of concept](scripts/README.md), an unfilled order mints nothing.
6. Naira received is **reconciled** against tokens minted and burned.

Investors do not hold, transfer or redeem the token. Investors sell assets on TrovoP2P or any other platform where the asset is listed. The investor **signs this settlement transaction in Trovo App when placing the order**, so the investor keeps control of the account.

**cNGN** can be added later as an additional funding route once it is available on Stellar and approved. It is not a launch condition.

## 5. Key flows

**Primary issuance.** Issuer submits terms in Trovo Manager → compliance review → issuing account is created with authorization flags → eligible investors establish trustlines → issuer authorizes trustlines and distributes → Horizon confirms → registry records the issuance.

**Secondary transfer.** Investor initiates a transfer or matched trade → the wallet (Trovo App or an external wallet) signs → transaction is submitted via Horizon → authorization flags are enforced by the ledger → settlement is reflected in balances and the registry.

**Distribution and redemption.** Trovo Manager schedules a batch → where a public stablecoin is available, SDP executes payments with retries (at launch, naira distributions are paid to investors' bank accounts through banking partners) → callbacks update the asset lifecycle → reconciliation against Trovotech's internal ledger closes the batch.

**Confidential balance operation (optional).** Client generates a zero-knowledge proof → proof and encrypted update are verified by the contract → an authorized auditor can request selective disclosure.

## 6. Launch scope (end of Tranche 3)

Live on Stellar mainnet:

1. Trovo App and Trovo Manager operating on Stellar, with asset issuance, authorization controls and investor accounts
2. Anchor Platform with SEP-10, SEP-12 and SEP-24 flows for naira-funded purchases, settled through the internal NGN settlement token (SEP-31 remains a later extension)
3. Stellar Disbursement Platform deployed and validated on mainnet for stablecoin payouts, ready for use as public stablecoins become available in each jurisdiction Trovotech operates in. At launch, naira coupons and dividends are paid directly to investors' bank accounts through Trovotech's integrated banking partners and reconciled against onchain ownership records
4. Stellar Wallets Kit for connecting investor wallets
5. Migration of existing records from Bantu with their history preserved

## 7. Definition of done if external conditions are not in place

- **SEC conditions not met for an asset or investor category:** Trovotech launches only for the assets and investors it is permitted to serve, restricts holding to approved accounts through Stellar authorization controls, and agrees any adjusted measurement window with SCF in advance.
- **Confidential Token audits not complete:** the confidential component stays on testnet, its deliverables are limited to testnet integration and a documented production-readiness assessment, and its unspent budget is reassigned to Anchor Platform and SDP hardening with SCF's agreement. Mainnet launch does not depend on it.
- **cNGN not yet available on Stellar:** nothing changes at launch, because purchases settle through the internal NGN settlement token.
- **No suitable public stablecoin for payouts:** distributions continue through banking partners, and the SDP is validated with a limited mainnet batch.

## 8. Migration from Bantu

1. **Parallel environment:** stand up the Anchor Platform, SDP and (optionally) Confidential Token contracts on Stellar testnet alongside the live Bantu system. No cutover until testnet validation passes.
2. **Shadow integration:** run equivalent test transactions on both ledgers and compare.
3. **Reference preservation:** each Bantu record carries a cross-reference into the Stellar-side ledger so history stays auditable.
4. **Reconciliation:** automated comparison during the parallel run; discrepancies resolved before production traffic moves.
5. **Controlled cutover:** production accounts, issuances and holdings migrate in a defined window with user acceptance testing.
6. **Stabilization:** post-migration monitoring and a documented rollback and escalation path.

## 9. Onchain success metric (Tranche 3)

Net asset value (NAV) of tokenized real-world assets issued on Stellar mainnet through Trovo App, computed from circulating supply read from Stellar multiplied by the NAV per token set in Trovo Manager, together with verified investor accounts and distribution batches. Measured on mainnet and submitted with Tranche 3, no later than 30 days after launch, with targets sized to a first pilot issuance: at least 1 tokenized asset issued, 250 verified investor accounts (each with a funded Stellar account and a trustline), 1 distribution batch paid and reconciled, a limited USDC validation batch through the Stellar Disbursement Platform, and NAV of at least US$1,000,000; reporting continues monthly for 120 days after launch with US$5,000,000 NAV as a stretch goal. All onchain accounts and contract IDs will be registered with SCF and listed in this repository.

## 10. Regulatory position

The integration operates under the Nigerian SEC's Accelerated Regulatory Incubation Programme. Trovotech holds a **conditional Approval in Principle (2 July 2026)**, which is not a final licence, together with a testnet no-objection for testnet activity. Public issuance on Stellar mainnet remains subject to the SEC's conditions.

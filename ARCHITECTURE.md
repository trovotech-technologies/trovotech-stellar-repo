# Architecture

Public version of the Stellar Integration Technical Architecture submitted with Trovotech's SCF Build Award application. Status: **design for a pre-launch platform; Stellar integration is in development.** Budget and staffing are not published here. The submitted document's threat-model and open-source sections are in [`THREAT_MODEL.md`](THREAT_MODEL.md) and [`OPEN_SOURCE_PLAN.md`](OPEN_SOURCE_PLAN.md).

Trovotech is integrating Stellar as a core settlement and asset-issuance network for its regulated capital-markets platform. The outcome is a production path for issuing, transferring, distributing and redeeming tokenized real-world assets (real estate, agriculture, bonds, mutual funds, mortgage-backed securities and other investment products) under Nigerian SEC oversight, with an auditable migration path from Bantu to Stellar mainnet. The funded work centres on the **Anchor Platform** and **Stellar Disbursement Platform**, with Stellar asset issuance and wallet work linking them to Trovo App.

## 1. Starting point: Bantu

Trovotech's production platform runs on Bantu, a Stellar-derived blockchain that reuses Stellar's core design: the transaction model, native asset architecture, XDR encoding, Ed25519 signing and Stellar-compatible SDKs. Three products sit on top of it:

- **Trovo App**: non-custodial investor wallet (account management, balances, transaction signing) and issuer tokenization initiation platform
- **TrovoP2P**: secondary-market transfer and matching
- **Trovo Manager**: issuer and institutional console for asset administration, lifecycle events and reporting

Because Bantu already speaks the Stellar protocol, the work is an **integration and migration**, not a rebuild: account models, signing flows and asset semantics carry over largely unchanged. What changes is the ledger that transactions settle on, the network services behind each product, and the Stellar Ecosystem Proposals (SEPs) implemented.

## 2. Target architecture

Four layers connect Trovotech products to the Stellar ledger.

```mermaid
flowchart TD
  subgraph Client["Client layer"]
    A["Trovo App, non-custodial investor wallet"]
    M["Trovo Manager, issuer and institutional console"]
    P["TrovoP2P, secondary-market transfers"]
    W["Investors' own wallets via Stellar Wallets Kit"]
  end
  subgraph Integration["Integration layer"]
    O["Transaction orchestration and Stellar SDK client<br/>Production monitoring and reconciliation services"]
  end
  subgraph Services["Stellar network services"]
    AP["Anchor Platform: SEP-24/31, fiat and NGN stablecoin rails<br/>(e.g. cNGN where available)"]
    SDP["Stellar Disbursement Platform: bulk distributions and redemptions"]
    CT["Confidential Token (OpenZeppelin): optional privacy layer,<br/>testnet developer preview"]
  end
  L["Stellar ledger: accounts, trustlines, native asset issuance,<br/>authorization and clawback flags, Horizon API and Stellar SDK access"]
  W --> A
  A --> O
  M --> O
  P --> O
  O --> AP
  O --> SDP
  O -.-> CT
  AP --> L
  SDP --> L
  CT -.-> L
  O --> L
```

At launch, naira funding settles through Trovotech's internal NGN settlement token (section 4); cNGN and SEP-31 are later additions.

## 3. Integration components

| Function | Stellar building block | Trovotech system | What it does |
|---|---|---|---|
| Non-custodial wallet | Stellar accounts, Ed25519 signing, trustlines | Trovo App | Account creation, balance display, trustline management, transaction signing |
| Wallet connection | **Stellar Wallets Kit** | Trovo App (web) | Investors connect an existing Stellar wallet (such as Freighter, xBull or LOBSTR) and sign trustline, transfer and SEP-10 authentication transactions with keys they control |
| RWA issuance and registry | Native asset issuance, `AUTH_REQUIRED`, `AUTH_REVOCABLE`, clawback | Trovo App, ownership registry | Issues tokenized real-world asset interests; enforces investor eligibility and asset-level governance |
| Fiat and NGN rails | **Anchor Platform** (SEP-24 interactive deposit/withdrawal, SEP-31 cross-border, SEP-12 KYC) | Trovo App, payment processing | Naira funding of purchases; confirmed payment triggers minting of the internal NGN settlement token, used to cross the order on the Stellar DEX; cNGN can be added later as a funding route |
| Bulk distributions | **Stellar Disbursement Platform** | Trovo Manager, asset administration | Dividend, coupon and redemption payouts in stablecoins as public stablecoins become available per jurisdiction (batching, retries, status tracking); validated on mainnet with a limited batch; bank-paid naira distributions at launch |
| Institutional privacy (optional) | OpenZeppelin Confidential Token contracts | Trovo App, authorization model | Confidential balances and transfers with auditor-registry disclosure; testnet developer preview. Not on the SCF Integration List, and nothing else depends on it |
| Monitoring and connectivity | Horizon API, Stellar SDK | Trovo Manager, backend APIs | Transaction submission, status polling, reconciliation, institutional reporting |
| Onboarding | Sponsored account creation, fee and reserve management | Trovo App | Reduces the XLM reserve and fee burden for first-time investors |

## 4. NGN settlement token

Trovotech's **internal NGN settlement token on Stellar** is a transaction instrument, not a product for investors.

1. **Before a naira payment is accepted, the order book is checked** so that the order can be filled.
2. The investor pays in naira through the Anchor Platform.
3. When the payment is confirmed, the token is **minted to the investor's account in a single transaction** that adds a temporary trustline, crosses the investor's order on the Stellar DEX, delivers the asset to the investor's wallet and removes the trustline, so the wallet cannot hold the token.
4. If the order is not filled, the token is **burned** and the naira is **refunded**. Because the mint is part of the settlement transaction, a rejected transaction mints no token, so in that case only the naira needs refunding, as the [Testnet proof of concept](scripts/README.md) shows.
5. Each unit is minted only against confirmed naira received, and naira received is **reconciled** against tokens minted and burned.

Investors do not hold, transfer or redeem the token. The investor **signs this settlement transaction in Trovo App when placing the order**. cNGN can be added as an additional funding route once it is available on Stellar and approved; it is not a launch condition.

## 5. Transaction and data flows

**Primary issuance**

1. The issuer submits asset terms through Trovo Manager; compliance review confirms eligibility rules.
2. The Trovotech backend creates the Stellar issuing account and sets authorization flags (`AUTH_REQUIRED`, `AUTH_REVOCABLE` and clawback as needed).
3. Eligible investors establish trustlines to the asset from Trovo App.
4. The issuing account authorizes the trustlines and sends the initial distribution; Horizon confirms settlement.
5. The ownership registry and transaction orchestration layer record the issuance for reconciliation and reporting.

**Secondary transfer (TrovoP2P)**

1. The investor initiates a transfer or matched trade in TrovoP2P.
2. Trovo App builds and signs the Stellar transaction (Ed25519); an investor using their own wallet signs through the Stellar Wallets Kit.
3. The transaction is submitted via Horizon; authorization checks run against the asset's control flags.
4. Settlement is confirmed on-ledger and reflected in both parties' balances and the registry.

**Distribution and redemption (via SDP)**

1. Trovo Manager schedules a dividend, coupon or redemption batch against the asset's holder list.
2. Where a public stablecoin is available for the jurisdiction, the Stellar Disbursement Platform executes bulk payments, handling retries and exceptions. At launch, naira distributions are paid directly to investors' bank accounts through Trovotech's integrated banking partners instead.
3. Payment status callbacks update the asset lifecycle and payment administration services.
4. SDP records or bank payout records are reconciled against Trovotech's internal ledger and onchain ownership records before the batch is closed.

**Confidential balance operation (optional)**

1. An authorized investor or institution initiates a confidential deposit, transfer or withdrawal in Trovo App.
2. The client generates the required zero-knowledge proof.
3. The proof and encrypted balance update are submitted to the Confidential Token contract for verification.
4. An authorized auditor can request selective disclosure through the auditor registry without exposing the balance publicly.

## 6. Security, compliance and authorization

- **Asset-level controls:** issuing accounts use `AUTH_REQUIRED` and `AUTH_REVOCABLE`, with clawback controls, so only eligible, KYC'd investors can hold or transfer a given asset token; eligibility can be revoked if an investor's status changes.
- **KYC/AML:** handled through the Anchor Platform's SEP-12 KYC exchange ahead of any deposit, withdrawal or stablecoin interaction, keeping identity data off-ledger.
- **Confidential-asset compliance:** the Confidential Token contracts pair privacy with an auditor registry, so authorized regulators or auditors can request selective disclosure. As a testnet developer preview with audits in progress, it is optional: sender and recipient addresses and deposit and withdrawal amounts stay public (only balances and transfer amounts are hidden), tokens must be wrapped from an existing SEP-41 token, and mainnet use follows completion of its audits and independent review.
- **Key management:** investors keep their own keys (Trovo App's non-custodial signing, or an external wallet connected through the Stellar Wallets Kit), so Trovotech never holds investor private keys. Trovotech's issuer, distribution and sponsor accounts are controlled by multisignature (threshold) signing. Signers load their keys into Trovotech's in-house signing vault, which signs a transaction only once the required approvals are in place, so no single person can move assets. The issuer account is used only for issuance and authorization changes, at the highest threshold; the distribution account handles routine transfers and payouts under a lower threshold and spending limits; the sponsor account holds only a small, capped balance for fees and reserves and is topped up on a schedule. Signing events are logged and reviewed, and changing a signer requires the higher threshold. The vault design is assessed in the Tranche 2 threat model, with an independent review and an evaluation of hardware-backed key storage.
- **Sanctions and restricted-use screening:** consistent with SCF's restrictions on fund use, Trovotech screens counterparties against sanctioned-jurisdiction and sanctioned-person lists before onboarding.

The threat model and monitoring plan follow the SDF guides and are a Tranche 2 deliverable (2.4). A [public summary](THREAT_MODEL.md) is in this repository.

## 7. Production infrastructure and operations

- **Transaction monitoring:** Trovo Manager's backend polls Horizon and listens for ledger events across issuance, transfer, disbursement and confidential-asset operations, flagging failures, retries and duplicate notifications for operator review.
- **Reconciliation:** scheduled jobs match on-ledger transaction records against internal asset administration and payment systems, closing each distribution or redemption batch only once matched.
- **Fee and reserve management:** sponsored account creation and transaction-fee arrangements cover the XLM base reserve and fees for new investors, so onboarding does not require them to hold XLM.
- **Operational controls:** documented procedures for disbursement approval, exception handling and incident response, aligned with the reporting needs of trustees, custodians and fund managers.
- **Audit readiness:** the Confidential Token auditor-registry workflow and standard Horizon transaction history give regulators and institutional counterparties a consistent audit trail.

## 8. Launch scope (end of Tranche 3)

Live on Stellar mainnet:

1. Trovo App and Trovo Manager operating on Stellar, with asset issuance, authorization controls and investor accounts
2. Anchor Platform with SEP-10, SEP-12 and SEP-24 flows for naira-funded purchases, settled through the internal NGN settlement token; cNGN may be added if available on Stellar and approved; SEP-31 remains a later extension
3. Stellar Disbursement Platform deployed and validated on mainnet for stablecoin payouts, ready for use as public stablecoins become available in each jurisdiction Trovotech operates in. At launch, naira coupons and dividends are paid directly to investors' bank accounts through Trovotech's integrated banking partners and reconciled against onchain records
4. Stellar Wallets Kit for connecting investor wallets
5. Migration of existing records from Bantu with their history preserved

Investors sell assets on TrovoP2P or other platforms where the asset is listed.

## 9. Definition of done if external conditions are not in place

- **SEC conditions not met for an asset or investor category:** Trovotech launches on mainnet only for the assets and investors it is permitted to serve, restricts holding to approved accounts through Stellar authorization controls, and agrees any adjusted onchain-metric window with SCF in advance.
- **Confidential Token audits not complete:** the confidential component stays on testnet, its deliverables are limited to testnet integration and a documented production-readiness assessment, and the unspent budget is reassigned to Anchor Platform and SDP hardening with SCF's agreement. Mainnet launch does not depend on it.
- **cNGN not yet available on Stellar:** nothing changes at launch, because purchases settle through the internal NGN settlement token.
- **No suitable public stablecoin for payouts:** distributions continue through banking partners, and the SDP is validated with a limited mainnet batch.

## 10. Migration from Bantu

1. **Parallel environment** (Tranche 1): stand up the Anchor Platform, SDP and Confidential Token contracts on Stellar testnet alongside the live Bantu system. No cutover until testnet validation passes.
2. **Shadow integration** (Tranche 2): connect Trovo App, Trovo Manager and backend services to Stellar testnet in parallel with Bantu, so both ledgers process equivalent test transactions for comparison, together with the threat model, monitoring plan and validation user testing.
3. **Reference preservation:** every Bantu transaction and asset record carries a cross-reference into the Stellar-side ledger, so ownership and transaction history stay auditable.
4. **Reconciliation:** automated comparison during the parallel run; discrepancies are logged and resolved before production traffic moves.
5. **Controlled cutover** (Tranche 3): production accounts, issuances and holdings migrate to Stellar mainnet in a defined window, with user acceptance testing by selected investors and institutional participants.
6. **Stabilization:** post-migration monitoring and a documented rollback and escalation path, with professional user testing completed as required for Tranche 3.

## 11. Onchain success metric and reporting (Tranche 3)

**Metric:** net asset value (NAV) of tokenized real-world assets issued on Stellar mainnet through Trovo App, calculated from circulating supply (issued supply less issuer-held balances) read directly from Stellar, multiplied by the latest NAV per token set in Trovo Manager. Supporting figures: verified investor accounts holding Stellar-issued assets, and distribution batches paid and reconciled against onchain ownership records.

**Targets**, measured on Stellar mainnet and submitted with Tranche 3, no later than 30 days after mainnet launch:

1. At least 1 tokenized asset issued on mainnet, with its issuer account, asset code and authorization settings registered with SCF
2. At least 250 verified investor accounts, each with a funded Stellar account and a trustline to an asset issued through Trovo App
3. At least 1 distribution batch paid and reconciled against onchain ownership records, plus a limited mainnet validation batch in USDC through the Stellar Disbursement Platform
4. NAV of at least US$1,000,000 of assets issued on mainnet

These targets are sized to a first pilot issuance because Trovotech does not yet hold issuer mandates. Monthly reporting to SCF continues for 120 days after launch, with US$5,000,000 NAV as a stretch goal. Public issuance depends on the SEC's regulatory conditions; any restriction affecting timing will be agreed with SCF in advance.

**Onchain footprint**, registered with SCF at award: asset issuing accounts, distribution accounts, app-operated and sponsored accounts, and any Soroban contract IDs.

**Tracking and reporting:** reconciliation against Trovo Manager records; a dashboard showing NAV, investor accounts and distribution batches with Stellar transaction links; monthly updates to SCF during the window; and a Tranche 3 submission with start and end snapshots, account IDs and an exportable data file.

## 12. Regulatory position

The integration operates under the Nigerian SEC's Accelerated Regulatory Incubation Programme. Trovotech holds a **conditional Approval in Principle (2 July 2026)**, which is not a final licence, together with a testnet no-objection for testnet activity. Public issuance on Stellar mainnet remains subject to the SEC's conditions.

Publication of code and evidence is covered in the [open-source plan](OPEN_SOURCE_PLAN.md).

## 13. Delivery roadmap

| Tranche | Target date | Key deliverables |
|---|---|---|
| 0 | On award approval | Environment and infrastructure provisioning (Anchor Platform and SDP hosting, Stellar testnet and mainnet infrastructure, key-management setup) |
| 1: integration foundation and Stellar asset MVP | 31 Jan 2027 | Anchor Platform development deployment; SDP integration foundation; Confidential Token testnet deployment (optional privacy layer); Stellar asset issuance, wallet and transaction foundation; Stellar Wallets Kit integration |
| 2: full integration and institutional privacy testnet | 28 Feb 2027 | Anchor Platform functional integration (including NGN stablecoin interoperability); SDP functional integration; confidential asset and proof integration; cross-component and migration testing; threat model and monitoring plan; validation user testing |
| 3: production readiness and mainnet launch | 31 May 2027 | Production Anchor Platform and SDP integration; confidential token production integration (subject to audits and review); production migration, mainnet launch and onchain metric; validation user testing |

## Glossary

| Term | Meaning |
|---|---|
| Horizon API | Stellar's HTTP API for submitting transactions and querying ledger state |
| XDR | External Data Representation, Stellar's binary encoding for transactions and ledger entries |
| Trustline | An account-level opt-in that lets an account hold a specific issued asset |
| SEP | Stellar Ecosystem Proposal, a standard protocol for a specific function (for example SEP-24 interactive deposit and withdrawal) |
| Anchor Platform | Reference implementation that lets an institution act as a fiat or stablecoin on- and off-ramp through SEPs |
| Stellar Disbursement Platform (SDP) | Open-source tool for bulk, trackable payments to many recipients on Stellar |
| Confidential Token | OpenZeppelin's contract set for privacy-preserving balances and transfers using zero-knowledge proofs |
| cNGN | A Nigerian-naira stablecoin issued on several networks; use on Stellar depends on the issuer making it available there |
| Ed25519 | The signature scheme Stellar uses for account keys and transaction signing |
| NAV | Net asset value: the value of the circulating supply of a tokenized asset at its latest NAV per token |
| SEP-41 | Stellar's standard token interface for Soroban contracts; Stellar assets are exposed through it by their Stellar Asset Contract |
| Stellar Wallets Kit | Open-source library that connects many Stellar wallets to an application through one interface |
| Multisignature (multisig) | An account setup in which several keys must approve a transaction, according to thresholds set on the account |

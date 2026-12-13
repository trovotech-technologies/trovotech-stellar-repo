# Threat Model: Public Summary

**Status:** summary of the planned threat model. The full threat model and monitoring plan, following the Stellar Development Foundation's guidance, are the **Tranche 2 deliverable (2.4)**. This document will be replaced by the completed public version at that point. Items below describe the **intended design**, and each control will be marked *implemented* or *planned* in the Tranche 2 release.

Detailed key-handling procedures, vault internals and network layouts are **intentionally not published** and are shared with SCF reviewers on request.

## 1. Scope

Trovotech's Stellar integration: Trovo App, Trovo Manager, TrovoP2P, the integration layer, the Anchor Platform, the Stellar Disbursement Platform, the Stellar Wallets Kit connector, Trovotech's signing vault and, if enabled, the Confidential Token client.

## 2. Assets to protect

| Asset | Why it matters |
|---|---|
| Issuer, distribution and sponsor account keys | Control issuance, authorization, payouts and fee funding |
| Investor keys | Held by investors (Trovo App wallet or external wallet); Trovotech never holds them |
| Naira received and the NGN settlement token mint process | Tokens must be minted only against confirmed naira |
| Investor identity data (KYC) | Regulated personal data; kept off-ledger |
| Ownership registry and reconciliation records | Source of truth for investor entitlements |
| Anchor and SDP credentials and callbacks; banking-partner payout instructions | Authorize fiat-side and payout flows |

## 3. Actors

External attackers; malicious or compromised investors; compromised insider or signer; compromised third-party dependency or service provider; malicious website or wallet-connection phishing.

## 4. Threats and intended mitigations

| # | Threat | Intended mitigation |
|---|---|---|
| 1 | Theft or misuse of issuer/distribution/sponsor keys | Multisignature thresholds on all three account roles; separate roles and thresholds; issuer account used only for issuance and authorization changes; sponsor account holds a small, capped balance; signing happens inside a controlled vault, not on individual machines |
| 2 | Single insider moves assets | No single signer can meet a threshold; approval required before signing; signing events logged and reviewed |
| 3 | Signer key loss or compromise | Documented signer onboarding, rotation and removal, with signer changes requiring the higher threshold |
| 4 | Vault compromise | Independent review of the vault design in Tranche 2; evaluation of hardware-backed key storage; alerting on unusual signing activity |
| 5 | Unauthorised holding or transfer of regulated assets | Stellar `AUTH_REQUIRED` and `AUTH_REVOCABLE` flags enforced by the ledger; eligibility revocable if investor status changes |
| 6 | Fraudulent anchor sessions or forged callbacks | SEP-10 authenticated sessions; signed callbacks; allow-listed endpoints |
| 7 | Fraudulent or erroneous payout batches (SDP stablecoin batches and bank-paid naira distributions) | Maker-checker approval before execution, including bank payout instructions; reconciliation before a batch is closed; idempotent submission |
| 8 | Duplicate or replayed transactions | Idempotent submission, duplicate-notification handling, signature verification before any registry update |
| 9 | Phishing through wallet connection | Signing requests display transaction details; connection limited to the Stellar Wallets Kit's supported wallets; users sign only with their own wallet |
| 10 | Sponsored-account abuse (draining fee sponsor) | Capped sponsor balance; rate limits; low-balance and anomaly alerts |
| 11 | Unauthorised or excess minting of the NGN settlement token; payment fraud; unfilled orders | Minting only on confirmed naira payment; mint and burn restricted to controlled signing; reconciliation of naira received against tokens minted and burned; order-book check before payment is accepted; burn and refund if an order is not filled; temporary trustline removed after settlement so investors never hold the token; alerts on mismatches |
| 12 | Leakage of identity data | KYC handled through SEP-12; identity data kept off-ledger; access controls and logging |
| 13 | Regulatory restriction changes the permitted investor set | Authorization controls restrict holding to approved accounts; scope adjusts per the definition of done in `ARCHITECTURE.md` |
| 14 | Confidential Token risks (proof-client key handling, auditor-key custody, immature code) | Optional layer; testnet only until audits and independent review are complete; disclosure logging |
| 15 | Third-party dependency compromise | Pinned versions, dependency review, tracking of upstream security advisories |
| 16 | Migration error when moving from Bantu to Stellar | Parallel run, cross-references for every record, automated reconciliation, rollback path |

## 5. Monitoring and alerting (planned)

Alerts for failed or stuck transactions, reconciliation mismatches, low sponsor-account reserves, unusual issuer-account activity, unexpected signer changes, and failed or repeated anchor authentication. Alerts feed a documented incident-response path.

## 6. Residual risk and known limits

- The platform is pre-launch, and the controls above are not yet all operating in production.
- Smart-contract and vault code can contain defects despite review; independent audits are **not** funded by the SCF budget and will be arranged separately **[arrangement to be confirmed]**.
- The Confidential Token is a testnet developer preview; sender and recipient addresses and deposit and withdrawal amounts stay public, and only balances and transfer amounts are hidden.

## 7. Reporting vulnerabilities

Report privately to **[security contact email, to be confirmed]**. We aim to acknowledge reports within **[x]** business days.

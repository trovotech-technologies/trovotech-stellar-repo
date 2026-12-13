# Open-Source Plan

## Principles

- Publish what lets others **verify, reuse and audit** the Stellar integration.
- Keep private only what would weaken security or expose Trovotech's proprietary product.
- Tie every release to a tranche deliverable so progress is checkable.

## What is published and what is not

| Published in this repository | Kept private |
|---|---|
| Architecture and public threat-model summary (from submission) | Proprietary application code (Trovo App, Trovo Manager, TrovoP2P) |
| This open-source plan | Signing vault implementation and key-handling procedures |
| Stellar or Soroban smart contracts developed under the award | Investor and issuer data, KYC records, commercial agreements |
| Stellar-specific integration code and configuration: Anchor Platform and SDP configuration, deployment scripts, Wallets Kit connector | Credentials, keys and environment secrets |
| Test plans, integration test report summaries, reconciliation summaries | Detailed network layouts and internal runbooks |
| Monitoring plan (public version) | |

The OpenZeppelin Confidential Token contracts are OpenZeppelin's open-source code and are used, not re-licensed, by Trovotech.

## Licence

Apache License 2.0 **[proposed; to be confirmed by Trovotech before publication]**, covering documentation, scripts, configuration and any contracts published here. Third-party components keep their own licences. See `LICENSE`.

## Release schedule

| When | Release |
|---|---|
| At submission | `README.md`, `ARCHITECTURE.md`, `THREAT_MODEL.md` (summary), this plan |
| Tranche 1 (target 31 Jan 2027) | Anchor Platform and SDP development configuration; Wallets Kit connector; testnet asset issuance and authorization scripts; testnet account IDs, asset codes and transaction hashes |
| Tranche 2 (target 28 Feb 2027) | Integration test report summary; completed public threat model and monitoring plan; reconciliation summary; any contracts under test |
| Tranche 3 (target 31 May 2027) | Production configuration (secrets removed); mainnet account IDs, asset codes and contract IDs; mainnet transaction hashes; onchain-metric dashboard link and methodology |

Dates are targets that depend on award approval.

## Public verification standard

A deliverable counts as complete only when its evidence is public:

1. A **tagged release** or commit in this repository.
2. For Stellar activity: **account IDs, asset codes, contract IDs and transaction hashes**, linked to a public explorer such as stellar.expert (testnet in Tranches 1 and 2, mainnet in Tranche 3).
3. For the Anchor Platform: a public `stellar.toml` and reachable SEP endpoints, plus hashes from test deposits and withdrawals.
4. For the SDP: batch identifiers and resulting transaction hashes (testnet batches, and a limited mainnet validation batch).
5. A short public write-up, with a demo recording where useful.

Confidential business data is redacted; onchain references are not.

## Proposed repository layout

```
/
├── README.md
├── ARCHITECTURE.md
├── THREAT_MODEL.md
├── OPEN_SOURCE_PLAN.md
├── LICENSE
├── anchor/        # Anchor Platform configuration (Tranche 1+)
├── sdp/           # Stellar Disbursement Platform configuration (Tranche 1+)
├── wallets-kit/   # Wallets Kit connector (Tranche 1+)
├── contracts/     # Soroban contracts, if any (as developed)
├── scripts/       # Issuance, authorization and deployment scripts
├── evidence/      # Account IDs, asset codes, tx hashes per tranche
└── docs/          # Test summaries, monitoring plan, write-ups
```

## Governance and contributions

Trovotech maintains the repository. Issues and pull requests are welcome for published components. Contributions are accepted under the repository licence. Security reports go through the private channel in `README.md`, not public issues.

## Maintenance commitment

Trovotech will keep the published material current through the award period and will mark any component that is superseded or deprecated. **[Post-award maintenance commitment to be confirmed.]**

# Trovotech × Stellar: Integration Architecture

Public documentation for Trovotech's planned integration with the Stellar network, prepared for the Stellar Community Fund (SCF) Build Award, Integration Track.

> **Status (read first):** Trovotech's platform is **pre-launch**. The production platform runs on **Bantu**, a Stellar-derived network. The Stellar integration described here is **in development**. It is **not live on Stellar mainnet**, and any demonstrations to date are on **test networks with test assets**. Trovotech holds a **conditional Approval in Principle** from the Nigerian SEC (Accelerated Regulatory Incubation Programme, 2 July 2026). This is **not a final licence**, and public issuance is subject to the SEC's conditions.

## What Trovotech is

Trovotech Limited (Lagos, Nigeria) is building regulated tokenized capital-markets infrastructure for African issuers and investors. Its products are:

- **Trovo App**: non-custodial investor wallet and issuer tokenization platform
- **TrovoP2P**: secondary-market transfer and matching
- **Trovo Manager**: issuer and institutional console for asset administration, lifecycle events and reporting

## What this repository contains

| File | Purpose |
|---|---|
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Target architecture on Stellar, data flows, launch scope and definition of done |
| [`THREAT_MODEL.md`](THREAT_MODEL.md) | Public summary of the threat model (the full model is a Tranche 2 deliverable) |
| [`OPEN_SOURCE_PLAN.md`](OPEN_SOURCE_PLAN.md) | What will be published, under which licence, and when |
| [`LICENSE`](LICENSE) | Apache License 2.0, applying to the material in this repository |

It also contains a [**Stellar Testnet proof of concept**](scripts/README.md) with [public transaction evidence](evidence/testnet/README.md). Application configuration and contract releases will be added tranche by tranche, as set out in the open-source plan.

## Stellar components in scope

Three SCF Integration List building blocks:

1. **Stellar Anchor Platform**: naira funding of purchases through SEP-10, SEP-12 and SEP-24
2. **Stellar Disbursement Platform (SDP)**: bulk investor payouts in public stablecoins as they become available (at launch, naira distributions are paid through Trovotech's banking partners)
3. **Stellar Wallets Kit**: lets investors connect existing Stellar wallets and sign with keys Trovotech never holds

Plus native Stellar asset issuance and authorization controls (`AUTH_REQUIRED`, `AUTH_REVOCABLE`, clawback) and the Horizon API.

**Optional, not on the Integration List:** OpenZeppelin's Confidential Token contracts (testnet developer preview, audits in progress). No other deliverable depends on it.

## Delivery plan

| Tranche | Target date | Focus |
|---|---|---|
| 0 | On award approval | Environment and infrastructure provisioning |
| 1 | 31 Jan 2027 | Anchor Platform and SDP development deployments; Wallets Kit integration; Stellar asset issuance and wallet foundation (testnet) |
| 2 | 28 Feb 2027 | Full testnet integration; threat model and monitoring plan; validation user testing |
| 3 | 31 May 2027 | Mainnet production integration, migration from Bantu, mainnet launch and onchain metric |

Dates are targets and depend on award approval.

## How progress will be verified

Every deliverable is accompanied by public evidence: a tagged release in this repository, Stellar account IDs, asset codes, contract IDs and transaction hashes with explorer links, and a public `stellar.toml` with reachable SEP endpoints where relevant. See [`OPEN_SOURCE_PLAN.md`](OPEN_SOURCE_PLAN.md#public-verification-standard).

## Security

Please report suspected vulnerabilities privately to [security@trovotech.io](mailto:security@trovotech.io). Do not open public issues for security reports.

## Contact

Trovotech Limited, Lagos, Nigeria. [info@trovotech.io](mailto:info@trovotech.io) · [trovotech.io](https://trovotech.io)

## Licence

Documentation in this repository is released under the Apache License 2.0 (see [`LICENSE`](LICENSE)). This does not grant any right to Trovotech's trademarks or to its proprietary application code, which is not part of this repository.

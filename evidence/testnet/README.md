# Stellar Testnet evidence

**Proof of concept on Testnet with test assets.** These transactions were produced by the scripts in [`scripts/`](../../scripts/), not by the Trovotech applications, and nothing here is on mainnet. Naira payments are simulated. Testnet is reset periodically, after which these links stop resolving.

## Assets

| Code | Issuer |
|---|---|
| `TRVDEMO` | [`GDH7WBEZ3OW6KEP7RXOYQQV72TBI4VDKENCSF4ZZM5AJ5PHA7FHOOQ4M`](https://stellar.expert/explorer/testnet/asset/TRVDEMO-GDH7WBEZ3OW6KEP7RXOYQQV72TBI4VDKENCSF4ZZM5AJ5PHA7FHOOQ4M) |
| `TNGN` | [`GBS553VFN7BTTDD2LBGHQCKHM6NXJR7CWZRWANXSMQXWP4DO2ZC3KTHS`](https://stellar.expert/explorer/testnet/asset/TNGN-GBS553VFN7BTTDD2LBGHQCKHM6NXJR7CWZRWANXSMQXWP4DO2ZC3KTHS) |

## Accounts

| Role | Account |
|---|---|
| treasury | [`GDIJ7BGZKLWXD6HZQFQ4Y4TH3SQJ4MSUHXI5FUHEMX6POJHIS5UECN77`](https://stellar.expert/explorer/testnet/account/GDIJ7BGZKLWXD6HZQFQ4Y4TH3SQJ4MSUHXI5FUHEMX6POJHIS5UECN77) |
| sponsor | [`GCIAY5NXB5R3T7PE7BYC55X2Z3QGPXKYJ6L5WWLAO76LPEL265RFMMOR`](https://stellar.expert/explorer/testnet/account/GCIAY5NXB5R3T7PE7BYC55X2Z3QGPXKYJ6L5WWLAO76LPEL265RFMMOR) |
| assetIssuer | [`GDH7WBEZ3OW6KEP7RXOYQQV72TBI4VDKENCSF4ZZM5AJ5PHA7FHOOQ4M`](https://stellar.expert/explorer/testnet/account/GDH7WBEZ3OW6KEP7RXOYQQV72TBI4VDKENCSF4ZZM5AJ5PHA7FHOOQ4M) |
| distribution | [`GBNLYPYGZP7IEAX5MRIENFCOJ3N7WV2MXMA3E4AISG7FNV3OZZAZCDWW`](https://stellar.expert/explorer/testnet/account/GBNLYPYGZP7IEAX5MRIENFCOJ3N7WV2MXMA3E4AISG7FNV3OZZAZCDWW) |
| ngnIssuer | [`GBS553VFN7BTTDD2LBGHQCKHM6NXJR7CWZRWANXSMQXWP4DO2ZC3KTHS`](https://stellar.expert/explorer/testnet/account/GBS553VFN7BTTDD2LBGHQCKHM6NXJR7CWZRWANXSMQXWP4DO2ZC3KTHS) |
| settlementChannel | [`GAU5UB4F666EOLSIOJZBHSFU5ZDVXHBKACSEZNZFZOEMHF6F5XVROUKH`](https://stellar.expert/explorer/testnet/account/GAU5UB4F666EOLSIOJZBHSFU5ZDVXHBKACSEZNZFZOEMHF6F5XVROUKH) |
| investorA | [`GDXPT3AMSXKTTJMJKDD23KPVH5CB4T362WRGV4Y47BJQFVDV55EAF2WO`](https://stellar.expert/explorer/testnet/account/GDXPT3AMSXKTTJMJKDD23KPVH5CB4T362WRGV4Y47BJQFVDV55EAF2WO) |
| investorB | [`GDB6UAIBDZKKXCM7FZ5IELKOJQXT6HLQAZ2XS5NX2TRR5NYT35Z44RBL`](https://stellar.expert/explorer/testnet/account/GDB6UAIBDZKKXCM7FZ5IELKOJQXT6HLQAZ2XS5NX2TRR5NYT35Z44RBL) |
| investorNotApproved | [`GA2GZIGZVY3XRTBQUIDN7DYGH2UW4AEY3EGZEOFWYZJN2UPF4VYGJSAP`](https://stellar.expert/explorer/testnet/account/GA2GZIGZVY3XRTBQUIDN7DYGH2UW4AEY3EGZEOFWYZJN2UPF4VYGJSAP) |

## Transactions

A "rejected" row is a transaction the network included in a ledger and refused, with the result code shown.

| What it shows | Result | Transaction |
|---|---|---|
| Sponsor: account created | success | [`480b2260b3d5…`](https://stellar.expert/explorer/testnet/tx/480b2260b3d55760236a5e38927865a3b80e7c9db5437ffc6079a7df3f95aee1) |
| Asset issuer: account created | success | [`61f443833855…`](https://stellar.expert/explorer/testnet/tx/61f44383385558166917ed09045206c75aa8dd83dab6590f39c8300a136eb70f) |
| Distribution: account created | success | [`c8c70d70427a…`](https://stellar.expert/explorer/testnet/tx/c8c70d70427a62e2787d9aa7c4602e942e054d886736c2aac7cade623630fcd6) |
| NGN issuer: account created | success | [`2f4490836ca9…`](https://stellar.expert/explorer/testnet/tx/2f4490836ca9a2ce6c2c4bb14c2a11c19196d3ae37589015d462fa0eb33b8cfc) |
| Settlement channel: account created | success | [`d2fba85fd53c…`](https://stellar.expert/explorer/testnet/tx/d2fba85fd53c9181e14178f0655ddbd4a54b9713457ae566a353a1098fc26760) |
| Asset issuer: authorization flags and multisignature thresholds | success | [`aae69007ab20…`](https://stellar.expert/explorer/testnet/tx/aae69007ab209efea45115a6881b5b00f649df81afb17806b3dc51d20d9ce0d0) |
| NGN issuer: authorization flags and multisignature thresholds | success | [`15cf64a1e6e1…`](https://stellar.expert/explorer/testnet/tx/15cf64a1e6e1bc9b2e63afc56c83b1faa8cd830488bc88de0f0bfa1deb5d8f8c) |
| Distribution: multisignature thresholds | success | [`62c978f138f5…`](https://stellar.expert/explorer/testnet/tx/62c978f138f58e0b56b418807e510a370571f115466d0a872acc22b6e5493614) |
| Sponsor: multisignature thresholds | success | [`be75b45154ae…`](https://stellar.expert/explorer/testnet/tx/be75b45154aeab4dbd197937916db3ba0d94a4587031f48038982c55178302e8) |
| Investor A: sponsored account and TRVDEMO trustline | success | [`63a9a72c3a4e…`](https://stellar.expert/explorer/testnet/tx/63a9a72c3a4e603b33969f897c461ad629acc6f78d6ac189868f9ccc61a971cf) |
| Investor A: approved to hold TRVDEMO | success | [`0c51b72f3b09…`](https://stellar.expert/explorer/testnet/tx/0c51b72f3b094dfdb5f0b40c353051c47c53b944cc13aa3efed318f4e714c1ce) |
| Investor B: sponsored account and TRVDEMO trustline | success | [`950f36507bb3…`](https://stellar.expert/explorer/testnet/tx/950f36507bb349702ab46e1af323ec25fc493a0a857394c767c0097c18b60112) |
| Investor B: approved to hold TRVDEMO | success | [`21ea196fe4af…`](https://stellar.expert/explorer/testnet/tx/21ea196fe4afae1ecf43e254586cfba58f79e21d33a8480f55657a9a17a60c59) |
| Unapproved investor: sponsored account and TRVDEMO trustline | success | [`ceae10d24ee8…`](https://stellar.expert/explorer/testnet/tx/ceae10d24ee8faf8d2e4b5049be99bdbb9d61c9761b75960543bf68df738bcdf) |
| Distribution: TRVDEMO trustline | success | [`efc9a5f1617f…`](https://stellar.expert/explorer/testnet/tx/efc9a5f1617f399b2142c4f0e8d926cae81791f3c207eee5145a656e062eeab4) |
| Distribution: TNGN trustline | success | [`ca83b184ef14…`](https://stellar.expert/explorer/testnet/tx/ca83b184ef14b2a03d85fd2d6283bbe836591d6cffc9c181b822be121c90e302) |
| Distribution: authorized for TRVDEMO | success | [`5a717cc8ef18…`](https://stellar.expert/explorer/testnet/tx/5a717cc8ef18db795e346fb953c8b529dabe3d96d68e0bf8797762001106472f) |
| Distribution: authorized for TNGN | success | [`d2c3cb9badb9…`](https://stellar.expert/explorer/testnet/tx/d2c3cb9badb9e31486daec2421f848169041edd9a60f028d344f4a810589a0f7) |
| Issuance: 1000 TRVDEMO to distribution | success | [`f42a48eabe80…`](https://stellar.expert/explorer/testnet/tx/f42a48eabe809b28b86d1b18149174caef2e57dbdaefe340904140333b72da52) |
| Primary offer: TRVDEMO for TNGN on the Stellar DEX | success | [`5f3dbf640adf…`](https://stellar.expert/explorer/testnet/tx/5f3dbf640adf6462d5c790ea5bcb2b8b1b918329d6dba6de5546ffff3c8ca447) |
| Distribution: 20 TRVDEMO to investor A | success | [`cf0878dca622…`](https://stellar.expert/explorer/testnet/tx/cf0878dca622f83f44c9ded6d6bdff60aba8f7529127430cd9f4bb7d564a6a71) |
| Permitted transfer: investor A to approved investor B | success | [`b4719423cf07…`](https://stellar.expert/explorer/testnet/tx/b4719423cf07dfea9753f54f86fb48f616099249a827d35caa5f6aefd3225b49) |
| Rejected transfer: investor A to an investor who is not approved | rejected (`op_not_authorized`) | [`5dd8695f7d72…`](https://stellar.expert/explorer/testnet/tx/5dd8695f7d72167c2517e38c807cb45c597c5655358d400c10838ba1ca757474) |
| Clawback: issuer recovers 1 TRVDEMO from investor B | success | [`fb24554b77db…`](https://stellar.expert/explorer/testnet/tx/fb24554b77db5b046e4247c607d86ec961b855cf566a88bfcd5665f5598f4728) |
| Settlement: mint TNGN, cross the DEX order, remove the trustline | success | [`440809a6a2d1…`](https://stellar.expert/explorer/testnet/tx/440809a6a2d12e51d7759b434a5d21b0b7e5cd5b1bd50a5dac16b3396d1567e1) |
| Unfilled order: whole settlement rejected, no TNGN minted | rejected (`op_under_dest_min`) | [`6b76d4761981…`](https://stellar.expert/explorer/testnet/tx/6b76d4761981e2c6dfbc64f2677de9a523897e2a1e656fc80814b5e4ad4e04d2) |

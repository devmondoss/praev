# Form answers that change

Every field not listed here stays as in `INSTAWARDS_FORM_EN.md`.

## What are you building?

Drops "without trusting praev", which is too strong while praev stores the forecasts and may hold the committee keys.

> praev seals people's probability forecasts on Stellar before an event happens and scores them against a pre-agreed official source, so anyone can check who to trust and on what. It is not gambling: nobody stakes money on an outcome.

## Problem statement & objective

> praev's v1 Soroban contract enforces roles, time windows and final states, but it only sees a hash of each forecast. Checking the reveal and computing the score happen on praev's server, and the outcome depends on one resolver key per question. In 30 days we move those three points into the contract, so a forecaster's Brier score is computed and read on the Stellar ledger.

## Deliverable 1

**What:**
> New Soroban contract v2 with a binary commitment, a permissionless `reveal` that verifies it on-chain, and `score` / `get_profile` that compute the Brier loss per account and mode in integer arithmetic and count sealed, revealed and scored forecasts. An ADR first, because it changes the commitment semantics.

**Evidence:**
> Public commits and `cargo test` output (including negative and anti-copy tests); Testnet transactions for deploy, reveal and score; rejected cases shown by tests and simulation output; the on-chain profile equals the score recomputed independently off-chain.

## Deliverable 2

**What:**
> A fixed 3-member committee (2 approvals on the same outcome and evidence resolve), INVALID by `expire` if there is no quorum, and a curator that is a native Stellar multisig account (2 of 3).

**Evidence:**
> Negative authorization tests per role; Testnet transactions of two approvals resolving a question, an expiry without quorum and a question created with two curator signatures; a written key-compromise table.

## Deliverable 3

**What:**
> Adapt sealing, indexer and public verifier to v2, and run the first real-wallet cycle with two real wallets. Includes 30 days of hosting and database.

**Evidence:**
> Demo video; T25 record with date, commit and result (it is NOT RUN today); transaction hashes; verifier page showing a match for a v2 question; updated docs.

## Out of scope

> Mainnet and any mainnet cost; external audit; payments of any kind, rewards, payouts, tokens or financial products; several AI agents; automatic resolution for every data source; committee rotation, disputes or a resolver network; migration of v1 questions; marketing and user acquisition.

## Budget per deliverable

> Deliverable 1: USD 1,900. Deliverable 2: USD 1,200. Deliverable 3: USD 1,900 (USD 1,600 development, USD 300 infrastructure). Total: USD 5,000. Engineering hours and infrastructure only.

## Weekly plan

- **Week 1:** ADRs and test vector; multisig curator check; real-wallet baseline on v1; contract v2 `reveal`.
- **Week 2:** `score`, `get_profile`, committee `approve` and `expire`; negative tests; Testnet deployment and full committee cycle.
- **Week 3:** Adapt sealing, reveal job, indexer and verifier to v2.
- **Week 4:** Full v2 cycle with two real wallets; key documentation, evidence pack, demo video and final report.

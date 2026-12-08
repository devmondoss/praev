# praev: Statement of Work

**Program:** Instawards LATAM x Stellar, December 2026 · **Chapter:** Peru · **Network:** Stellar Testnet · **Duration:** 30 days · **Requested:** USD 5,000 in XLM

**Repository:** https://github.com/devmondoss/praev (public, MIT) · **App:** https://praev.vercel.app
**Contract (v1, Testnet):** CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X

## 1. Summary

praev is a public track record for forecasters. A person commits a probability and their reasons before an event; the commitment is sealed on Stellar and hidden until the question closes; an official source agreed in advance decides the outcome; and anyone can recompute who was right and how often. It is not gambling: nobody stakes money on an outcome and no payment depends on who is right.

## 2. Problem and objective

**Problem.** The v1 Soroban contract already enforces roles, time windows, version order and final states, but it only sees a hash of each forecast. Three things that decide whether a track record can be trusted still happen outside it: (1) checking a revealed forecast against its commitment, (2) computing the score, and (3) deciding the outcome, which depends on a single resolver key per question. The v1 commitment is a SHA-256 of canonical JSON, which the contract cannot parse to check the probability.

**Objective (30 days).** Move those three points into the contract, so that a forecaster's Brier score is computed and read on the Stellar ledger.

## 3. What already exists (not funded by this sprint)

- Soroban contract `PraevRegistry` on Testnet. As of 7 Dec 2026, Stellar Expert shows 194 contract invocations with 0 errors: 154 questions created, 31 sealed forecasts and 8 resolutions. A first audit of 35 transactions (4 Dec 2026) is in `docs/evidencias-stellar.md`.
- Public verifier page that recomputes specification and commitment hashes in the browser and compares them with the contract.
- An AI rival that seals its own forecast from its own Stellar account. Next.js app, PostgreSQL, wallet signing flow, 26 contract unit tests.

**Known limits.** The signing flow has never been run with a real browser-extension wallet (test case T25 is NOT RUN; only a simulated wallet was used). All 31 sealed forecasts so far come from 10 accounts controlled by the team (8 simulated forecasters, the AI rival and a demo account), not from real forecasters. Resolution today is manual and done by one operator.

## 4. Deliverables

### Deliverable 1: Contract v2 with verifiable reveal and on-chain score (USD 1,900)

**What.** An ADR first, because the commitment semantics change. Then a new contract (v1 has no upgrade function, so v2 is a new deployment and v1 stays as historical record).

- Commitment v2 is a binary preimage: `SHA-256("praev.commit.v2" || contract || question_id || forecaster || seq || probability_bps || thesis_hash || salt)`. The reasoning text stays off-chain; only its hash goes in. Including the forecaster stops anyone from copying another person's commitment.
- `reveal`: after close, latest version only, once, rejects any mismatch. It is permissionless: anyone holding the preimage can submit it, so praev reveals every forecast it stores and authors can reveal from their own receipt.
- `score`: callable by anyone after resolution; integer loss `(p - 10000*y)^2`; no double counting.
- `get_profile`: per account and mode (LIVE and DEMO never mixed), counting sealed, revealed and scored forecasts, so unrevealed ones stay visible.

**Evidence.** Public commits and `cargo test` output, including negative and anti-copy tests. ADR in the repository. Testnet transactions for deployment, a reveal and a score. Rejected cases shown with tests and with RPC simulation output returning the contract error code. The profile read from the contract equals the score recomputed independently off-chain for the same forecasts.

### Deliverable 2: Committee resolution and key security (USD 1,200)

**What.**

- A fixed 3-member committee set at deployment. `approve(question, member, outcome, evidence_hash)` is authorized by each member. The question resolves when two members approve the same outcome and evidence.
- `expire`: callable by anyone after the deadline; without quorum the question becomes INVALID and is not scored.
- The curator is a classic Stellar multisig account (2 of 3, medium and high thresholds set to 2), so key rotation uses native signer changes. Validated on Testnet on day one.
- Curator and committee accounts cannot forecast.

**[CHOOSE ONE AND DELETE THE OTHER]**
- *Variant A:* Two of the three committee members will be people outside the praev team, each holding their own key. Their addresses are fixed in week 1, before the contract is deployed.
- *Variant B:* All committee keys are held by the builder during the sprint: this proves the mechanism, not independence. External members are the next step.

**Evidence.** Negative tests for every role. Testnet transactions of two approvals that resolve a question, an expiry without quorum, and a question created with two curator signatures. A written key-compromise table.

### Deliverable 3: Integration and first real-wallet cycle (USD 1,900)

**What.** Adapt sealing, the indexer and the public verifier to v2, so the verifier shows the reveal and the score read from the ledger. Run T25 on v1 in week 1 to find wallet problems early, then the full v2 cycle with two real wallets on Testnet. Update documentation and publish an evidence pack. Includes 30 days of hosting and database (USD 300 of this line).

**Evidence.** Demo video. T25 record with date, commit and result. Transaction hashes. Verifier page showing a match for a v2 question. Updated documentation.

**Total: USD 5,000** (engineering hours and infrastructure only).

## 5. Out of scope

Mainnet deployment and any mainnet cost. External security audit. Payments of any kind (the existing test sponsorship and tip payments are not changed or funded), rewards, payouts, tokens or financial products. Several AI agents. Automatic resolution for every data source. Committee rotation, disputes, or a resolver network beyond the 3-member committee. Migration of v1 questions. Marketing and user acquisition.

## 6. Timeline

| Week | Work |
|---|---|
| 1 | ADRs and a fixed test vector. Multisig curator check on Testnet. T25 on v1. Contract v2 `reveal`. |
| 2 | `score`, `get_profile`, `approve`, `expire`. Negative tests. Testnet deployment and a full committee cycle. |
| 3 | Adapt sealing, reveal job, indexer and verifier to v2. |
| 4 | Full v2 cycle with two real wallets. Key documentation, evidence pack, demo video and final report. |

**Cut line.** If time runs short, convenience work (operator screens, profile display outside the verifier) is dropped first. Reveal, score, quorum and the real-wallet cycle stay.

## 7. Security model

| Role | Today | After the sprint |
|---|---|---|
| Curator (creates questions) | One key in a local keystore | Stellar multisig account (2 of 3) |
| Resolution | One resolver key per question | Fixed 3-member committee, threshold 2 |
| AI agent | Own account | Same: it can only forecast |
| Contract upgrade | No upgrade function | No upgrade key; v2 is a new deployment |

- One curator signer compromised: no effect; the other two remove it. Two compromised: they can create questions and cancel open ones, but cannot change sealed forecasts, resolve, or change the committee.
- One committee key compromised: it cannot resolve alone. Two compromised: they could set a false outcome, visible on the ledger; the answer is a new deployment.
- No quorum before the deadline: INVALID, nobody is scored.
- A forecaster who never reveals is not scored, and the gap shows in the profile counters.

## 8. Why Stellar is the core

Stellar plays the role of notary and clock. Its ledger timestamp is the only authority on "before the close"; each forecast is signed by its author's account; the contract enforces who may create questions, forecast and resolve; and native multisig lets us split control of the curator role without writing code. Because writes are cheap and fast, a forecaster can update a forecast until the close. Remove Stellar and praev becomes a database that users must trust. The pattern could be written for other networks, and we do not claim otherwise; what Stellar gives this first version is a neutral, inexpensive and verifiable record, and a path to local payments through anchors in Latin America.

This sprint extends that role: the reveal check, the score and the quorum move inside the Soroban contract, with authorization by `require_auth` and identity by Stellar accounts. Database, hosting and language model provider are interchangeable.

## 9. After the sprint (not funded here)

**Who would use it in production:** people who must decide before something happens (for example, someone who has to pay in dollars next week) and people who anticipate well and want to prove it. **What is missing:** an external audit, real forecasters, source-specific committees with rotation and disputes, and a mainnet deployment. **Next steps:** a follow-on Instaward and an SCF Build Award application, if eligible.

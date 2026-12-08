<h1 align="center">praev</h1>

<p align="center">
  <b>Anticipa lo que importa</b> · <i>Anticipate what matters.</i><br>
  Forecasts that are sealed before and checked after.
</p>

<p align="center">
  <img alt="Network" src="https://img.shields.io/badge/network-Stellar%20Testnet-black">
  <img alt="Contracts" src="https://img.shields.io/badge/contracts-Soroban%20(Rust)-black">
  <img alt="App" src="https://img.shields.io/badge/app-Next.js%20%2B%20TypeScript-black">
  <img alt="Betting" src="https://img.shields.io/badge/betting-none-brightgreen">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-blue">
</p>

<p align="center">
  <a href="https://praev.vercel.app">App</a> ·
  <a href="https://youtube.com/shorts/8jf1m5SwVTQ">Demo video</a> ·
  <a href="https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X">Contract</a> ·
  <a href="docs/reviewer-guide-en.md">Reviewer guide</a> ·
  <a href="#verify-it-without-trusting-praev">Verify it</a> ·
  <a href="#table-of-contents">Index</a>
</p>

---

praev turns events with real consequences into yes/no questions. Before they happen, people (with an AI agent as a rival) say how likely they think the event is, and why. Each forecast is sealed, a source agreed in advance decides who was right, and over time you can see **whom to believe, and about what**.

| 1. Before | 2. At the close | 3. After |
|---|---|---|
| You pick a question whose rule, source and date are frozen. You seal your probability and your reasons on Stellar | All forecasts are revealed at once. Nobody could copy or change theirs | The official source resolves. Anyone can check it from their browser, and everyone's history is updated |

<p align="center">
  <a href="https://youtube.com/shorts/8jf1m5SwVTQ">
    <img src="https://img.youtube.com/vi/8jf1m5SwVTQ/maxresdefault.jpg" alt="praev demo video: the browser re-computes every hash against the Stellar contract" width="520">
  </a>
  <br>
  <b>▶ Watch the demo (under 3 minutes)</b> · <a href="https://youtube.com/shorts/8jf1m5SwVTQ">youtube.com/shorts/8jf1m5SwVTQ</a>
</p>

**First case (MVP):** Will the dollar go up? Will it rain in Piura? Will the El Niño Costero alert continue? Questions about Peru, resolved by sources such as the BCRP (Peru's central bank), SENAMHI (the national weather service) and ENFEN (the El Niño monitoring commission).

**Who it is for:** people who have to decide before something happens (for example, someone who must pay in dollars next week), and people who are good at anticipating and want to prove it. Reading and verifying is free and needs no account.

**App:** [praev.vercel.app](https://praev.vercel.app) · **Testnet contract:** [`CD6NNKKS…KY5X`](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X)

> **No betting.** (1) Nobody stakes money on an outcome. (2) Test payments (sponsoring a question, thanking a forecaster) have a fixed price and never depend on who is right. (3) praev holds no funds, and everything runs on Stellar Testnet.

## Table of contents

1. [Try it in 2 minutes](#try-it-in-2-minutes)
2. [Problem](#problem)
3. [Solution](#solution)
4. [How it works](#how-it-works)
5. [Why Stellar](#why-stellar)
6. [Stellar integration and how to verify](#stellar-integration-and-how-to-verify)
7. [Verifiable evidence (Stellar Testnet)](#verifiable-evidence-stellar-testnet)
8. [Architecture](#architecture)
9. [MVP: Stellar Codember Peru 2026](#mvp-stellar-codember-peru-2026)
10. [Limitations (as of the submission date)](#limitations-as-of-the-submission-date)
11. [What praev is not](#what-praev-is-not)
12. [Business model and FAQ](#business-model-and-faq)
13. [Stack](#stack)
14. [Run locally](#run-locally)
15. [Documentation](#documentation)
16. [Team](#team)
17. [Use of AI](#use-of-ai)
18. [Prior and third-party code](#prior-and-third-party-code)
19. [License](#license)

## Try it in 2 minutes

Reading and verifying needs no wallet. The app interface and the question texts are in Spanish (the MVP is about Peru); the [English reviewer guide](docs/reviewer-guide-en.md) explains each screen and has a glossary.

1. Open [praev.vercel.app](https://praev.vercel.app), skip the three-step introduction and pick a question from "Featured" (*Destacadas*).
2. Check a real result without trusting us: [`/verify`](https://praev.vercel.app/verify/023c01c3-9a87-4e4d-a7ff-6d72d2dc3e9a) recomputes the hashes in your browser and compares them with the contract (BCRP exchange rate).
3. See a full cycle with revealed forecasts, labeled [DEMO](https://praev.vercel.app/q/ebbc4982-f6a8-4d82-9caf-97a41ef44fae), and the [history](https://praev.vercel.app/makers?modo=DEMO) it leaves behind.
4. To sign a forecast you need a Stellar wallet on **Testnet** (Freighter, now called Varial, xBull, LOBSTR…); the app offers test XLM if your account has none. Signing with a real wallet is still listed as not tested end to end (see [Limitations](#limitations-as-of-the-submission-date)).

**Demo video (≤ 3 min):** [youtube.com/shorts/8jf1m5SwVTQ](https://youtube.com/shorts/8jf1m5SwVTQ)

**Prior awards and funding:** none. praev has not won prizes in earlier hackathons or buildathons, and has not received funding from the Stellar Community Fund (SCF) or an Instaward; this is its first submission.

## Problem

1. **Nobody is held accountable.** Someone says "high risk" and months later nobody checks whether they were right.
2. **People who do anticipate well cannot prove it.** Hits are remembered and misses are forgotten; there is no history that nobody can rewrite.
3. **The probability does not reach the decision.** "High, medium or low" does not say when to act, and almost nobody records what they decided with what information.

## Solution

| What praev does | How |
|---|---|
| Questions that can be resolved | Rule, source and date are frozen before anyone answers |
| Sealed forecasts | Probability, reasons and what would change their mind; hidden until the close |
| Verifiable history | Error (Brier), hits, and comparison with the historical frequency and with the AI, recomputable by anyone |
| Decision support | Consensus at the close, action threshold and a record of what was decided |

The business model, segments and hypotheses still to validate are in the [Lean Canvas](docs/00-foundation/08-lean-canvas.md) and in the [business FAQ](#business-model-and-faq) below.

## How it works

```text
 DECISION-MAKER            FORECASTERS                        praev / Stellar              OFFICIAL SOURCE
 proposes the question ──▶ probability and reasons      ──▶   seals the commitment   ──▶   resolves with the
 (a decision at stake)     (people and an AI rival)           (hidden until the close)     agreed rule
        ◀──── consensus at the close ◀──── revealed forecasts ◀──── result and score ◀────┘
```

| Role | What they do |
|---|---|
| Visitor | Reads questions, revealed forecasts, histories, evidence and the verifier, with no account |
| Decision-maker | Proposes a question with their context, signed with their wallet; receives the consensus at the close and records their decision |
| Forecaster | Builds a forecast, seals it with their wallet and can update it until the close; builds a history |
| AI rival | Seals its own forecast from its own account, as a yardstick; also summarizes evidence, without suggesting probabilities |
| Curator | Reviews proposals and publishes the question with its specification |
| Resolver | Applies the rule to the official evidence and signs the result |

In the code and in the technical documentation, a **thesis** (*tesis*) is a forecast with its reasons, a **maker** is a forecaster and a **taker** is a decision-maker.

## Why Stellar

The question that guides the design is **"would praev still exist without Stellar?"**. As a closed SaaS, a database with signatures would be enough. But praev promises that **anyone can verify a forecaster's history without trusting praev**, that nobody (praev included) can change a forecast after it is sealed, and that the history belongs to its author. That requires a neutral, public, cheap and fast record. There Stellar is not decoration: it is the trust layer.

### Function by function

| Function | What Stellar / Soroban provides | When it happens | Why it fits |
|---|---|---|---|
| **Identity (praev ID)** | A Stellar account as the technical identity; `require_auth` guarantees that only the holder signs | When connecting the wallet and on every write action | Nobody can publish on someone else's behalf; reputation follows the address, not an account in our database |
| **Publishing the question** | `create_question` records the hash of the specification, the structured times (close, observation window, resolution), the resolver and the LIVE/DEMO mode | When the curator opens the question | The rules are frozen and dated before anyone forecasts; the verifier compares the published specification with the chain |
| **Sealed forecast** | `submit_forecast` stores only the **commitment** to the forecast (a salted hash of probability and reasons), with versions (`seq`) that only move forward | From opening until the close | It proves what each person believed **before** the result without revealing it before the close: nobody copies and nobody edits. With a ledger every ≈5 s and minimal fees, updating a forecast costs almost nothing |
| **Close and reveal** | The ledger timestamp is the authoritative clock; the contract rejects commitments at `t ≥ closesAt` | Automatic, no keeper | Nobody, not even praev, can slip in a late forecast. At the close each revealed forecast is compared with its commitment; since the number of commitments is public, a hidden one shows |
| **Resolution** | `resolve` requires the signature of the assigned resolver, only inside its window, and stores the result + evidence hash; the terminal state is immutable. The contract prevents the resolver from forecasting | After the observation window | It separates the person who forecasts from the one who decides the truth, and leaves a public record of which evidence was used |
| **History** | Typed events (`#[contractevent]`) for each question, commitment and resolution | After each resolution | Brier, hit rate, calibration and decision P&L are recomputed off-chain from public records; there is no reputation table that an administrator can edit |
| **Public verification** | Public RPC and explorers (Stellar Expert, Stellar Lab) | At any time, with no account | A third party downloads the evidence, recomputes the hashes and compares them with the chain: match, mismatch or unavailable |
| **AI rival** | The agent seals its forecast from its own account; the payload includes model, provider, prompt version and cutoff date | When the agent forecasts | Humans and AI compete under the same rules and the same sealing; a model's history is auditable and a new version does not inherit the previous one |
| **Payments (ADR-043)** | Classic Testnet payment in XLM or Circle USDC. The server builds the transaction, the payer's wallet signs it and Horizon confirms amount, asset, destination and memo. Sponsorship to a public account, or a direct tip to a forecaster | When sponsoring a question or thanking an already sealed forecast | Fixed price, no custody, and independent of the result. The split by prior reputation is still pending |
| **Access from Latin America (future)** | Anchors and SEP-24 to move in and out of local currency; transaction costs of fractions of a cent | When scaling the commercial layer and payments | Makes it viable to charge and pay small amounts in the region without the friction of traditional banking |

### What Stellar does not prove

Stellar proves **integrity, order and authorization**: who published what, when, under which rule and with which evidence, with no silent rewriting. It does **not prove that the event is true**: a resolver could lie, which is why a resolution declares its source and its authority, and in the future will have committees and disputes. We also do not use a price oracle such as Reflector (SEP-40) as the judge: each question agrees in advance on a specific official source (for example, the interbank exchange rate that a central bank publishes for a given day), and many questions (rain, fishing bans, regulation) are not even prices. An on-chain oracle could be added in the future as an additional source.

## Stellar integration and how to verify

praev uses Stellar in two ways, both on **Testnet** (no mainnet and no tokens of its own):

1. **Registry.** The Soroban contract stores questions, forecast commitments and resolutions.
2. **Payments.** A classic transfer of XLM or Circle USDC, signed by the payer. It is not a bet: the price is fixed and does not depend on the result. praev does not hold the funds.

Payment details (prices, memo, trustline, routes) are in [docs/06-stellar/07-payments.md](docs/06-stellar/07-payments.md). The integration audit, with the 35 contract transactions, is in [docs/evidencias-stellar.md](docs/evidencias-stellar.md).

### What is on-chain and what is not

| On-chain | Off-chain (PostgreSQL) |
|---|---|
| Question: hash of the specification, resolver, mode and times (`create_question`) | Question text, rule and the bytes of the specification |
| Forecast: only the commitment `SHA-256(thesis + salt)`, signed by its author (`submit_forecast`) | The forecast itself, hidden until the close |
| Resolution: YES/NO/INVALID + `evidence_hash` (`resolve` / `invalidate`) | Bytes of the official source and the manifest |
| Payment: amount, asset (native XLM or Circle USDC), source, destination and a memo hash that cites the question, the proposal or the person | The receipt (`payments`): status, ledger and the text whose hash is the memo. There is no custodial balance |
| Contract events, ledger clock, authorization by role | Reputation (Brier, skill…), recomputable from public data. Payments do not enter the score |

Testnet USDC, Circle issuer verified on 4 Dec 2026: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`. It is not mainnet USDC and has no real value. A trustline is required on both the payer and the recipient.

### Contract and accounts

- **`PraevRegistry` contract:** [`CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X`](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X) (`contracts/praev-registry/src/lib.rs`).
- **Wasm:** `6d63f17913cdba2677cc2fc508b5563a2f32f96296ab111f80e713fd6020bab0` (`deployment.json`).
- **Upload and deployment (28 Nov 2026):** [`b9e71322…`](https://stellar.expert/explorer/testnet/tx/b9e71322984323ac894fd31d5289f176a63913cb2bc8c66b955e2afdf8f322dd) and [`46f0bfde…`](https://stellar.expert/explorer/testnet/tx/46f0bfdedd7cbfcb822c9df78b1d1b1f71d1a4355090180cf955f60aa1f35ef9).
- **Operational accounts:** curator `GBM6H4HBGNXGNKM4BX32CC3TCH6ALKDTAFRTNMBNSHB34ZSQL4QGBUPU`, resolver `GAN5CFF43LTYGVV46YBFD3ICYVWWCXDS2GLI3J3AHF3FQC3ZCR52257G`, agent `GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK`. The sponsorship treasury is `PRAEV_TREASURY_ADDRESS` (public, not in the repo).

### Key registry transactions

| What | Transaction |
|---|---|
| DEMO question created (1 Dec) | [`98939d72…`](https://stellar.expert/explorer/testnet/tx/98939d7232f6593c32b13e3b57ab9abc63e3c370aa5ca4d3be80607dd262ab0a) |
| Sealed forecast (technical account) | [`0bdca58e…`](https://stellar.expert/explorer/testnet/tx/0bdca58ea0506cfc5a95b21d4a88e7ce8c57ff03d0b5eab9b5ae9be9fe025676) |
| AI agent forecast | [`afd121cb…`](https://stellar.expert/explorer/testnet/tx/afd121cb003f7d08134b8af0d2f620790fd84bfa27ea192ec3097b3bfcfe0259) |
| DEMO resolution (YES) | [`4f15be46…`](https://stellar.expert/explorer/testnet/tx/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2) |
| LIVE resolution with SENAMHI (rain in Chulucanas, YES) | [`ef294b79…`](https://stellar.expert/explorer/testnet/tx/ef294b79045bc68a633d579898ba3f7b57fd4914fff1bfb511a5e2ba0a80c7c9) |
| Agent forecast on a LIVE question | [`6aff7a60…`](https://stellar.expert/explorer/testnet/tx/6aff7a60f4afad9aa38831477744cd75455b65a91d313639de01a79085a2c4bf) |

The evidence payments (accounts generated for the test, 10 XLM and 1 USDC) are listed at the end of [docs/evidencias-stellar.md](docs/evidencias-stellar.md). They are not in the production database: the script does not use the operator's keys or Postgres.

### Verify it without trusting praev

```bash
CID=CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X

# 1) Contract events, read from the network
curl -s "https://api.stellar.expert/explorer/testnet/contract/$CID/events?limit=200" | jq '._embedded.records | length'

# 2) A registry transaction: success, signer and time (DEMO resolution)
curl -s https://horizon-testnet.stellar.org/transactions/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2 \
  | jq '{successful, ledger, created_at, source_account}'

# 3) praev's proof and its evidence hash
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq '.receipts.resolution, .specHash'
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq -r .manifestBytesB64 | base64 -d | shasum -a 256
#    → 6f2e314347540f7f8d5e9a95bb62c333a591d45c3cc154aac14c9112a1e178f7

# 4) A real Testnet payment (10 XLM sponsorship, 4 Dec 2026): success, asset, amount, destination and memo
curl -s https://horizon-testnet.stellar.org/transactions/ce299fe3c6cd44a51cd0137c625e542b812491ae41aa84c629f348176fc0c189 | jq '{successful, memo_type, memo, source_account}'
curl -s https://horizon-testnet.stellar.org/transactions/ce299fe3c6cd44a51cd0137c625e542b812491ae41aa84c629f348176fc0c189/operations | jq '._embedded.records[] | {type, asset_type, asset_code, asset_issuer, amount, from, to}'

# 5) The Circle USDC issuer exists on Testnet
curl -s "https://horizon-testnet.stellar.org/assets?asset_code=USDC&asset_issuer=GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5" | jq '._embedded.records | length'

# 6) The contract Wasm and its tests
stellar contract fetch --id $CID --network testnet --out-file praev.wasm && shasum -a 256 praev.wasm
#    → 6d63f17913cdba2677cc2fc508b5563a2f32f96296ab111f80e713fd6020bab0
cargo test --locked --manifest-path contracts/Cargo.toml
```

You can also open <https://praev.vercel.app/verify/ebbc4982-f6a8-4d82-9caf-97a41ef44fae>: the browser queries the contract on the public RPC and recomputes the specification, the commitments and the hashes, with no wallet.

## Verifiable evidence (Stellar Testnet)

`PraevRegistry` contract: [`CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X`](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X). The ID, the Wasm hash, the upload and deployment transactions and the compiled commit are in [`deployment.json`](deployment.json).

**Full DEMO cycle (1 Dec 2026)**, question `ebbc4982-f6a8-4d82-9caf-97a41ef44fae` (technical simulation, labeled):

| Step | Transaction |
|---|---|
| Question created | [`98939d72…`](https://stellar.expert/explorer/testnet/tx/98939d7232f6593c32b13e3b57ab9abc63e3c370aa5ca4d3be80607dd262ab0a) |
| Human (test) forecast sealed | [`0bdca58e…`](https://stellar.expert/explorer/testnet/tx/0bdca58ea0506cfc5a95b21d4a88e7ce8c57ff03d0b5eab9b5ae9be9fe025676) |
| Reference rival (fictional) forecast sealed | [`afd121cb…`](https://stellar.expert/explorer/testnet/tx/afd121cb003f7d08134b8af0d2f620790fd84bfa27ea192ec3097b3bfcfe0259) |
| YES resolution (12 + 16 = 28 mm > 25) | [`4f15be46…`](https://stellar.expert/explorer/testnet/tx/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2) |

At the close the forecasts were revealed (median 6500, human 7000) and the profile came out with Brier 0.090 and 0.160, the exact examples from the [reputation document](docs/04-domain/10-reputation.md).

**Check it without trusting praev:** run the commands in [Verify it without trusting praev](#verify-it-without-trusting-praev) (the SHA-256 of the manifest equals the `evidence_hash` anchored on-chain), or open https://praev.vercel.app/verify/ebbc4982-f6a8-4d82-9caf-97a41ef44fae and your browser recomputes the hashes and compares them with the contract.

**LIVE questions** with official sources (BCRP for the exchange rate, SENAMHI for the rain in Chulucanas) and their historical anchor: see [`/api/v1/questions?mode=LIVE`](https://praev.vercel.app/api/v1/questions?mode=LIVE).

**Project status:** [docs/09-execution/08-status.md](docs/09-execution/08-status.md). **Guide for forecasters:** [docs/01-product/11-maker-guide.md](docs/01-product/11-maker-guide.md).

## Architecture

A modular monolith in Next.js. `src/domain` touches neither the network nor the database. `src/server` prepares the transactions, sends them only if the signature matches the hash it computed, and projects the contract events into PostgreSQL. The browser signs with the wallet. praev never sees that key, nor the keys of the operational accounts (those live in the stellar-cli keystore, on the operator's machine).

```mermaid
flowchart LR
  U[Browser] --> W[Next.js UI and API]
  U --> K[Wallet]
  K --> R[Soroban RPC testnet]
  K --> H[Horizon testnet]
  W --> P[(PostgreSQL)]
  W --> R
  W --> H
  R --> C[PraevRegistry contract]
  H --> Pay[XLM and USDC payments]
  O[Operator CLI] --> R
  O --> S[Official sources]
```

| Layer | What it stores |
|---|---|
| Soroban contract | Question hash, forecast commitment, result and evidence hash. It does not store the probability or any funds |
| Horizon | The payment itself: XLM or USDC, from the user's account to the treasury or to a forecaster, with a memo that points to the question or to that person |
| PostgreSQL | Question text, forecasts until the close, source bytes, receipts and intents. Confirmed payments, with hash and status, with no custodial balances |
| Browser | The signature and, for decision-makers, the local decision record |

Reading is public. Human writes are signed. A transaction is considered confirmed only after `SUCCESS` on the network and after checking the expected event or payment.

## MVP: Stellar Codember Peru 2026

The MVP demonstrates the full cycle on Stellar Testnet. On 4 Dec 2026 the production catalog had **148 questions (144 LIVE and 4 DEMO) across the 11 macro-categories of the [taxonomy](docs/04-domain/12-categories.md)** (economy and finance, climate, commodities and energy, regulation, logistics and trade, natural hazards, society, agrifood, networks and technology, fisheries, and health), with official sources such as BCRP, SENAMHI, APN (the national port authority), IGP (the geophysical institute), ENFEN, SUNAT (the tax authority), MINSA-CDC (the health ministry's disease-control center) and NOAA CPC (figures from the public API). Only **5 were resolved** (2 LIVE and 3 DEMO): an operator signs the resolution with the official source, and the exact number at the submission date is stated in the video and in the evidence.

The cases with the longest source history are the BCRP daily exchange rate and the hourly rain of an official SENAMHI station, because they answer live and resolve in 1–3 days.

| Included (P0) | Later (P1) |
|---|---|
| `PraevRegistry` Soroban contract on Testnet with sealed forecasts, and sponsorship and tip payments in XLM and Circle USDC (Testnet, no custody and no pot) | Splitting that payment among forecasters by prior reputation |
| LIVE catalog of 11 categories with official sources, and a labeled DEMO scenario | Automatic resolution for every source (today an operator signs) |
| Structured forecast with a wallet, sealing receipt and reveal at the close | Several competing AI agents |
| AI rival and evidence brief via LLM (pipeline and validation built; there is one real run with `claude-sonnet-5-5` supplied by the operator, ADR-040; the automatic path with OpenRouter is still untested because the key is missing) | Reputation-weighted consensus |
| History with metrics and a public verifier | Portable credential |
| Question proposals and a local decision record | Server-side decisions with authentication |

## Limitations (as of the submission date)

- **Testnet only.** There is no mainnet, no tokens of its own, no betting and no custody. There are test payments in XLM and Circle USDC (sponsorship and tip, fixed price, no real value and independent of the result). The split among forecasters by prior history is not there yet.
- **Signing with a real wallet has not been tested end to end.** The prepare → sign → send → confirm flow is tested with a simulated wallet on Testnet; the test with a browser extension is case T25 of the [test matrix](docs/08-quality/03-tests.md) and is listed as NOT RUN until it is executed.
- **The sealed forecasts so far come from the team's technical accounts**, not from real people; the history and the consensus only make sense with real people (they are invited with the [guide](docs/01-product/11-maker-guide.md)). DEMO cases are labeled and do not count in real rankings.
- **The automatic path of the AI rival is still untested** because the OpenRouter key is missing; there is one real run with `claude-sonnet-5-5` supplied by the operator and validated all the same (ADR-040). The pipeline (admitted evidence ids, time cutoff, abstention) is tested with a fake model, and the DEMO rival is fictional and labeled.
- **The resolver is an explicit operator**, not a decentralized network: it computes the rule over an official source, stores the exact bytes and anchors their hash, and the verifier recomputes them; a compromised operator could lie. Committee and disputes are P1.
- **Resolution is manual** (a local command with the team's keys): with no cron, questions that expire wait for the next run.
- **No full CSP and no per-IP limit** (reasoned decision in [security](docs/08-quality/01-security.md)); no external audit.
- **No automated browser tests** and no screen-reader test on a real device; the decision P&L lives in the decision-maker's browser and is not shown on the profile.
- **Sources:** BCRP series and SENAMHI stations are resolved with an adapter; for the rest the operator reads the official source. Sources publish with a delay and may revise data.

## What praev is not

- It is not a prediction market or a betting product, nor Polymarket or Kalshi: here nobody stakes money on the outcome and no payment depends on who is right.
- It is not an API aggregator or an AI forecast: sources only resolve, and the AI is a tool and a rival; the center is the judgment of real people.
- It does not replace official alerts or professional advice: it informs decisions, it does not make them.
- It does not claim superior accuracy or measured savings. The MVP shows that the cycle is intact and verifiable.

## Business model and FAQ

*Everything marked "hypothesis" has not been validated with users. Details: [docs/00-foundation/09-ideas-modelo-de-negocio.md](docs/00-foundation/09-ideas-modelo-de-negocio.md) (in Spanish) and the [Lean Canvas](docs/00-foundation/08-lean-canvas.md).*

**What is praev, really?**
A public track record of who anticipates well, and about what. A person commits a probability and their reasons before an event; the commitment is sealed on Stellar and hidden until the question closes; an official source agreed in advance decides the outcome; and anyone can recompute who was right and how often. It is predictive reputation on events with socioeconomic consequences, for companies and for individuals.

**Is this a prediction market or gambling?**
No. Nobody stakes money on an outcome, no payment depends on who is right, and praev holds no funds. Prediction markets show that there is demand for probabilities; praev's difference is the verifiable history of who is right, not a betting pool. Revenue would come from services (questions and decision workflows), never from a cut of bets.

**Who needs it?** *(hypothesis, no buyer confirmed yet)*
- **People who must decide before something happens:** an importer or treasury that has to pay in dollars next week, an agro-exporter exposed to rain or El Niño, a supply manager.
- **People who forecast well and want to prove it:** analysts and people with judgment who want a history nobody can rewrite.
- **The public:** communities, producers, researchers and journalists, who read and verify for free.

**How would they pay, and how much?** *(hypothesis)*
- **Fixed price per question**, split among forecasters by their *prior* reputation, never by whether they got this one right. Not implemented yet; today only fixed-price test payments (sponsor a question, thank a forecaster) exist, on Testnet.
- **Subscription per decision workflow:** private exposure, alerts, thresholds and a decision register. The buyer pays for context and workflow, never to move a forecast.
- **Later:** API with provenance, benchmarks of AI agents, disclosed sponsored questions.
- **How much:** the only figure we have is US$500–2,000 per month per workflow, taken from desk research and **not validated**; no priced offer exists yet. As an illustration, not data: what a buyer will pay is bounded by what they lose if they decide badly, so a fair price is a small fraction of that exposure. Only pilots with a real price will tell.

**How does demand work from start to finish?**
```text
decision-maker brings a question → a curator freezes rule, source and date
→ people (and an AI rival) seal forecasts → consensus at close
→ the decision-maker acts and records it → the official source resolves
→ score and history → better forecasters stand out → a more valuable consensus → more questions
```
The hard part is the two-sided start: without forecasters the consensus is worth little, and without a consensus nobody pays. Whether people will seal forecasts just to build a history (hypothesis H7) is untested; as of 7 Dec 2026 all 31 sealed forecasts come from 10 accounts controlled by the team.

**Ideas we are exploring (not built, not decided)**
- **Price transparency:** the platform publishes a reference price with its components (difficulty, horizon, size of the exposure, cost of resolving, number of forecasters sought) so a buyer sees why to pay more or less, and may offer more. The rule that does not move: payment is for taking part, never for the outcome. Today's fixed price would need an ADR to change.
- **Pseudonymous identity:** an account is a Stellar address, and reputation follows the address, not the person. Parties can benefit from each other without knowing who the other is; anyone who wants to show their history to a third party can link their identity by choice.
- **A channel without revealing identities:** only structured public clarifications tied to a question before it closes. Private messages between a buyer and a forecaster before the close would bias or leak, so they are excluded; after resolution they could be opt-in.

**What if two parties meet and leave the platform?**
We do not try to trap them. Charge for questions and decision workflows, not for introductions, so there is nothing to bypass. What stays on the platform is what cannot be taken away: the sealed, verifiable history, the neutral resolution by an official source, and the repeated measurement (every season brings new questions). A buyer who asks a provider for a verified record turns that record into a buying criterion. A history belongs to its author and is portable; it is not held hostage.

**Could this be built on another chain?**
Yes, the core pattern (commit, reveal, score, roles) could be written for other smart-contract networks, and we do not claim otherwise. Stellar gives this first version a neutral, cheap and verifiable record, native multisig with per-operation thresholds, and a path to local payments through anchors and USDC in Latin America. What is hard to copy is the accumulated track record, the official-source adapters, and the community around them.

**Who could use it first?**
Companies in northern Peru that advise or run crop decisions with sensors, satellites and drones, and the agro-exporters they serve, are a **discovery lead, not a customer**. They could be forecasters (sealing probabilities to prove a record), a channel to buyers, or buyers themselves. Their data can inform forecasters but never resolves a question: the source that helps forecast never decides the truth, and an official source agreed in advance (SENAMHI, ENFEN, BCRP) does.

**What is validated and what is not?**

| Piece | Status |
|---|---|
| Full technical cycle, verifiable by anyone | Works on Testnet |
| Fixed-price payments (sponsor, thank) | Works on Testnet |
| Reputation-based split between forecasters | Not implemented |
| Real forecasters sealing | **No evidence** (as of 7 Dec 2026: 31 sealed forecasts, all from team accounts) |
| Signing with a real wallet extension | **Not run** (case T25) |
| Buyers who pay, or decisions changed | **No evidence**; interviews and pilots are the next step |

## Stack

Next.js (App Router) + TypeScript + Tailwind · PostgreSQL (Supabase) · Rust/Soroban on Stellar Testnet · `@stellar/stellar-sdk` and Stellar Wallets Kit · OpenRouter for the AI agent, with structured output validated with Zod · Vitest and `cargo test` · deployed on Vercel.

The pinned versions are in [docs/03-architecture/01-stack.md](docs/03-architecture/01-stack.md).

## Run locally

Requirements: Node ≥ 22.12, Rust ≥ 1.91 with the `wasm32v1-none` target, and stellar-cli 30.0.1.

```bash
npm ci
cp .env.example .env.local      # fill in DATABASE_URL (Supabase, or Docker with compose.yaml)
npm run db:migrate
npm run dev                     # http://localhost:3000 · health at /api/v1/health
npm run lint && npm run typecheck && npm test
npm run contract:test && npm run contract:build
npm run contract:info            # reads the deployed contract and compares it with deployment.json
```

<details>
<summary><b>Operator commands</b> (the <code>curator</code>, <code>resolver</code> and <code>agent</code> keys live only in the stellar-cli keystore; see the <a href="docs/07-engineering/09-operations.md">runbook</a>)</summary>

```bash
npm run ops:daily                                  # reconciles, resolves what has expired and publishes ahead
# with PRAEV_LOCAL_OPS=1 in .env.local, the panel http://localhost:3000/operacion turns automatic execution on/off while the local app is running
npm run question:fx   -- --date 2026-12-07 --threshold 3.470   # exchange-rate spec  → questions/live/
npm run question:rain -- --date 2026-12-07 --threshold 1       # rain spec (Chulucanas)
npm run question:create  -- questions/live/<file>.json         # publishes with its anchor
npm run question:bulk -- --dry-run                 # validates data/questions/catalogo-2026-12.json (123)
npm run question:bulk                              # creates the catalog; skips an id or title already created
npm run question:resolve -- <questionId>           # preview, confirmation and resolver signature
npm run chain:reconcile                            # contract events → database (real getEvents cursor)
npm run demo:seed                                  # DEMO cycle: a question at +15 min with two sealed forecasts
npm run wallet:sim -- <questionId> <identity>      # simulates a wallet: prepare → sign → submit
npm run payment:e2e                                # two real Testnet payments (new accounts; does not use operator keys)
npm run agent:brief -- <questionId>                # evidence brief (requires OPENROUTER_API_KEY)
npm run agent:forecast -- <questionId>             # AI rival; `--fixture` only on DEMO questions
npm run proposal:review -- list                    # question proposals
```

</details>

The database is Supabase (PostgreSQL): the app uses the *pooled* URL (port 6543) and the operator scripts use the session one (port 5432); RLS is enabled on all tables (ADR-054). Details are in [06-env](docs/07-engineering/06-env.md), and loading the catalog is in the [runbook](docs/07-engineering/09-operations.md).

Deployed app: https://praev.vercel.app

## Documentation

Start with [AGENTS.md](AGENTS.md), the [scope](docs/02-mvp/01-scope.md), the [Scrum plan](docs/09-execution/06-scrum.md), the [product backlog](docs/09-execution/07-product-backlog.md) (with the [status and work split](docs/09-execution/08-status.md)) and the [decisions (ADRs)](docs/10-decisions/01-adrs.md). Most documents under `docs/` are in Spanish; the [English reviewer guide](docs/reviewer-guide-en.md) is the exception.

| Folder | Contents |
|---|---|
| [00-foundation](docs/00-foundation) | Vision, principles, impact, region, business, research synthesis, Lean Canvas, business-model ideas |
| [01-product](docs/01-product) | Users, journeys, navigation, visual system, screens, copy and accessibility |
| [02-mvp](docs/02-mvp) | Scope, initial cases, demo fixture, acceptance criteria |
| [03-architecture](docs/03-architecture) | Stack, topology, trust boundaries, repo tree |
| [04-domain](docs/04-domain) | Question, lifecycle, relevance, sealed thesis, evidence, consensus and anchor, exposure, decision, oracle, forecaster profile, identity, categories |
| [05-ai](docs/05-ai) | AI agent (brief and rival), output schema, evaluation and leakage |
| [06-stellar](docs/06-stellar) | Network, contract interface, storage and events, hashes, wallet, on-chain proof, payments |
| [07-engineering](docs/07-engineering) | SQL, API, errors, reconciliation, data sources, environment, setup, deployment |
| [08-quality](docs/08-quality) | Security, privacy, tests, fixtures, CI |
| [09-execution](docs/09-execution) | Scrum plan, product backlog (epics and stories), sprints, calendar, demo script, Codember checklist, definition of done |
| [10-decisions](docs/10-decisions) | ADRs, open questions, sources |

The baseline research is in [research/](research/README.md). Earlier versions of the documentation are kept in [archive/](archive/README.md) as a record of decisions; the git history of `archive/` and `research/` starts on 26 Nov 2026.

## Team

| Member | GitHub | Role |
|---|---|---|
| devmondoss | [@devmondoss](https://github.com/devmondoss) | Full development: product, Soroban contract, backend, interface and operations (pair programming with Claude Code) |

## Use of AI

The research (Deep Research reports) and the documentation were produced and organized with the help of AI tools, including Claude Code and Cursor. The team reviews it and is responsible for the content. The code is written in pair programming with Claude Code and is reviewed and committed by the team; PR #1 (Testnet payments) and PR #2 (December catalog) were prepared by Cursor cloud agents (the PR #2 commit declares it with `Co-authored-by`). Inside the product, the AI agent (evidence brief and reference rival) uses models through OpenRouter or, without a key, the output of a real model supplied by the operator and validated all the same (ADR-040): the rival sealed on 3 Dec on question `49184a6c-6331-46f7-8167-ba4f367fe6ad` was produced by `claude-sonnet-5-5` from Claude Code, and this is recorded in its provenance.

## Prior and third-party code

There is no prior code: everything is written during the official period of the buildathon (14 Nov – 4 Dec 2026). Third-party code:

| Source | Use | License |
|---|---|---|
| `create-next-app` 16.4.6 | Initial scaffold of the app (Next.js, TypeScript, ESLint and Tailwind configuration), adapted afterwards | MIT |
| npm dependencies and crates | Listed with exact versions in `package.json` and `contracts/Cargo.toml` | Each package's own |
| `@electric-sql/pglite` 0.5.16 (development only) | Postgres in Wasm for the database integration tests | Apache-2.0 |
| TS bindings of the contract | `src/server/stellar/bindings/`, generated by the `@stellar/stellar-sdk` 17.4.0 CLI from the deployed contract | Apache-2.0 |

## License

[MIT](LICENSE). Copyright (c) 2026 devmondoss.

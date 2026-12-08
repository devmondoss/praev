# Reviewer guide (English)

**Status:** Guide for reviewers who do not read Spanish · **Date:** 2026-12-07

The app interface and the question texts are currently in **Spanish**. This guide tells you what to open, in what order, what each screen means, and how to check the claims **without trusting us**. An English interface is planned. The question texts cannot simply be translated in place, because each question's specification is hashed and anchored on Stellar; translating the text would change the hash.

## What praev is

A public track record for forecasters. A person commits a probability and their reasons before an event; the commitment is sealed on Stellar and hidden until the question closes; an official source agreed in advance decides the outcome; and anyone can recompute who was right and how often. Nobody stakes money on outcomes, and praev holds no funds. Everything runs on **Stellar Testnet**.

## A 5-minute path (no wallet needed)

| Step | Open | What to look at |
|---|---|---|
| 1 | [praev.vercel.app](https://praev.vercel.app) | The radar of questions. Cards are tagged **LIVE** (official source, real question) or **DEMO** (technical simulation, labeled, never counted in real rankings) |
| 2 | [A resolved DEMO question](https://praev.vercel.app/q/ebbc4982-f6a8-4d82-9caf-97a41ef44fae) | A full cycle: the question and its rule, sealed forecasts revealed at the close, the human median against the AI rival, and the result |
| 3 | [Its verifier](https://praev.vercel.app/verify/ebbc4982-f6a8-4d82-9caf-97a41ef44fae) | **Your browser** reads the Stellar contract and recomputes the hashes (specification, commitments, evidence). It reports `match`, `mismatch` or `unavailable` |
| 4 | [A resolved LIVE question](https://praev.vercel.app/verify/023c01c3-9a87-4e4d-a7ff-6d72d2dc3e9a) | An exchange-rate question resolved with the central bank's published series (BCRP) |
| 5 | [Forecaster history](https://praev.vercel.app/makers?modo=DEMO) | Brier score, hit rate, comparison with the AI rival, sample size. Under 20 questions it says "Provisional" |
| 6 | [Methodology](https://praev.vercel.app/methodology) | How the score and the checks work |

## Check it without trusting praev

```bash
CID=CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X

# 1) Contract events, read from the network
curl -s "https://api.stellar.expert/explorer/testnet/contract/$CID/events?limit=200" | jq '._embedded.records | length'

# 2) A resolution transaction: success, signer and time
curl -s https://horizon-testnet.stellar.org/transactions/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2 \
  | jq '{successful, ledger, created_at, source_account}'

# 3) The proof praev publishes for a question, and its evidence hash
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq '.receipts.resolution, .specHash'
```

More commands, the contract, its Wasm hash and the transaction list are in the [README](../README.md#stellar-integration-and-how-to-verify) and in [docs/evidencias-stellar.md](evidencias-stellar.md).

**Numbers on 7 Dec 2026** (Stellar Expert, contract `CD6NNKKS…KY5X`): 194 contract invocations, 0 errors; 154 questions created, 31 sealed forecasts, 8 resolutions. All 31 sealed forecasts come from 10 accounts controlled by the team (8 simulated forecasters, the AI rival and a demo account), not from real forecasters.

## Interface glossary (Spanish → English)

| In the app | Means |
|---|---|
| Preguntas / Radar | Questions / the radar of open and resolved questions |
| Explorar preguntas | Explore questions |
| Abierta / Cerrada / Resuelta | Open / Closed / Resolved |
| Sellada / Revelada | Sealed (committed, hidden) / Revealed (shown at the close) |
| Pronosticar | Forecast (probability, reasons, what would change my mind, then sign) |
| Hacer mi pick / Pedir un pick | Make my forecast / Ask for a forecast (propose a question) |
| Decisión | Decision: compare the consensus with your action threshold; saved only in your browser |
| Historial | History: forecaster profiles |
| Frente al consenso / Frente a la IA | Against the consensus / Against the AI rival |
| Tasa de acierto | Hit rate |
| Provisional | Fewer than 20 questions; shown but not ranked |
| Comprobar el resultado / Verificar | Check the result (runs the verifier) |
| Ver un caso resuelto | See a resolved case |
| Proponer | Propose a question |
| Guía | Guide |

## What is real, what is not

- **Real:** the Soroban contract on Testnet, the verifier, the sealing flow, the official-source adapters (BCRP series and SENAMHI stations), and the resolutions already signed.
- **Labeled DEMO:** a technical simulation with team accounts; it is never presented as official data.
- **Not run yet:** signing with a real browser-extension wallet end to end (test case T25 is NOT RUN; only a simulated wallet was used).
- **Operator-resolved:** a single resolver key applies the pre-agreed rule to the official source and anchors the hash of the exact bytes. A compromised operator could lie, which is why the verifier recomputes everything. A committee is a next step.
- **No betting and no custody:** fixed-price test payments (sponsor a question, thank a forecaster) exist on Testnet and never depend on who is right.

## Where things are

- Contract: `contracts/praev-registry/src/lib.rs` (Rust/Soroban).
- Domain logic without network access: `src/domain`. Everything that talks to Stellar: `src/server/stellar`.
- Business model and open questions (hypotheses, nothing validated with buyers yet): [README FAQ](../README.md#business-model-and-faq) and [docs/00-foundation/09-ideas-modelo-de-negocio.md](00-foundation/09-ideas-modelo-de-negocio.md).

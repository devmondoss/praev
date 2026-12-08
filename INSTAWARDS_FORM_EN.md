# Instawards LATAM x Stellar: form answers (English)

Form: https://www.thebafnetwork.com/stellar/instawards/baf
Deadline: Mon 7 Dec, 11:59 PM Mexico City = **Tue 8 Dec, 12:59 AM Peru**. **Everything must be in English.**
File to upload: `INSTAWARDS_SOW_praev.docx` (Word, 10 MB max, English).

`[YOU]` marks what only you can answer. Do not invent it.

## 01 The project

- **Project name:** praev
- **Country / chapter:** Peru
- **What are you building?** praev seals people's probability forecasts on Stellar before an event happens and scores them against a pre-agreed official source, so anyone can verify who to trust and on what, without trusting praev. It is not gambling: nobody stakes money on an outcome.
- **Website, repo or demo:** https://github.com/devmondoss/praev · https://praev.vercel.app

## 02 The team

One builder, the main contact.
- **Full name, Email, Telegram:** `[YOU]`
- **Role:** Founder or CEO, or Engineering / technical. You do everything, so either is true. I would pick "Engineering / technical".

## 03 Is your project a fit?

| Question | Answer |
|---|---|
| Participation in the Peru chapter | `[YOU]` Pick the one that is true. "Actively" is judged by the Chapter Lead, so do not overstate it |
| Chapter Lead or ambassador | `[YOU]` Put the person who helped you (optional, but the rules ask to identify them) |
| Are you building on Stellar? | Yes, we already build on Stellar |
| Stage | `[YOU]` "Idea or prototype" is accurate if no real person has tried it. "MVP with test users" only if real people did. The repo says all sealed forecasts come from technical accounts |
| Talked to potential users? | `[YOU]` Only claim evidence you can show (interviews, demos, pilots) |
| Received an Instaward before? | No, this would be the first |
| Can you dedicate the next 30 days? | `[YOU]` The scope is sized for one full-time builder |

## 04 The proposal

- **GitHub repository:** https://github.com/devmondoss/praev
- **Team Stellar wallet (G...):** `[YOU]` Use a wallet **you** control (for example Freighter) and paste only the public address. **Do not use the curator, resolver or agent keys** (they are operational accounts with roles in the contract), and not the sponsorship treasury. Never share a secret key or seed
- **Requested amount (USD):** 5000 (must equal the sum of the budget lines)
- **Suggested sprint start date:** `[YOU]` A date you can really start
- **SOW file:** upload `INSTAWARDS_SOW_praev.docx`
- **Other documents (optional):** https://github.com/devmondoss/praev/blob/main/docs/evidencias-stellar.md (check it is on `main` and opens)

**Problem statement & objective:**
> Today praev's Soroban contract stores only a hash commitment of each forecast. Reveal checking, scoring and the decision of the outcome still happen outside the contract: on praev's server and with one resolver key per question. The contract cannot verify the commitment because it is a SHA-256 of canonical JSON. In 30 days we move those three trust points into the contract, so a forecaster's track record is read from the Stellar ledger and not computed by praev's server.

**Deliverable 1:**
- *What:* New Soroban contract v2 with a fixed-width commitment, a `reveal` function that verifies the commitment on-chain, and `score` / `get_profile` that compute and store the Brier loss per account and mode in integer arithmetic. An ADR first, because it changes the commitment semantics.
- *Evidence:* Public commits and `cargo test` output (including negative-auth and anti-copy tests); Testnet transactions for deploy, a successful reveal, a rejected reveal and a score; the on-chain profile equals the score recomputed independently off-chain.

**Deliverable 2:**
- *What:* Committee resolution (3 keys, threshold 2) with a dispute window, INVALID if there is no quorum, a two-step curator change with a 48-hour timelock, and a multisig curator account validated on Testnet.
- *Evidence:* Tests with negative authorization per role; Testnet transactions of a full committee cycle, a failed single-key finalization and a failed early curator change; a written key-compromise table.

**Deliverable 3:**
- *What:* Adapt sealing, indexer and public verifier to v2, and run the first real-wallet cycle (test case T25) with two real wallets. Includes 30 days of hosting and database.
- *Evidence:* Demo video; T25 record with date, commit and result (it is NOT RUN today); transaction hashes; verifier page showing a match for a v2 question; updated docs.

**Out of scope:**
> Mainnet and any mainnet cost; external audit; payments of any kind, rewards, payouts, tokens or financial products; revenue sharing based on reputation; several AI agents; automatic resolution for every data source; a resolver network beyond a 3-key committee; marketing and user acquisition.

**Budget per deliverable:**
> Deliverable 1: USD 1,900. Deliverable 2: USD 1,700. Deliverable 3: USD 1,400 (USD 1,100 development, USD 300 infrastructure). Total: USD 5,000. Engineering hours and infrastructure only. `[YOU]` Adjust to your real hours and costs; the lines must add up to the requested amount.

**Week 1:** ADR for commitment v2 and the committee policy; contract v2 with reveal, score and get_profile; unit tests; Testnet deployment; multisig curator check.
**Week 2:** Committee resolution, dispute window, timelocked curator change; negative-auth tests; a full committee cycle on Testnet.
**Week 3:** Adapt sealing, indexer and verifier to v2; the verifier recomputes reveal and score from the ledger.
**Week 4:** T25 with two real wallets; key-compromise documentation; evidence pack, demo video and final report.

**What comes after the sprint:** check "Apply for a follow-on Instaward (if eligible)" and "Apply to SCF Build Award".

**What have you contributed to the Ambassador chapter? (optional):** `[YOU]` Events, workshops, mentoring or content you really did.

## Acknowledgments

All 7 are required. Read the 6th (KYC and eligibility) in the official rules before checking it. Eligibility there includes being 18 or older and not being in a sanctioned jurisdiction.

## Before pressing Submit

- [ ] Every answer is in English.
- [ ] Budget lines add up to the requested amount.
- [ ] The wallet is yours and is not an operational key.
- [ ] You did not claim users, interviews or chapter activity you cannot show.
- [ ] The SOW says T25 is NOT RUN and that all sealed forecasts so far are from technical accounts. It does.
- [ ] Repo opens in a private browser window.
- [ ] Raven review done (https://raven.stellar.buzz/, open it in your own browser).
- [ ] Save a screenshot or confirmation email.

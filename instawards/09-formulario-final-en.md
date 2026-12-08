# Formulario final: copiar y pegar (variante A)

Formulario: https://www.thebafnetwork.com/stellar/instawards/baf · Cierre: **martes 8 dic, 12:59 a.m. (Lima)** · Todo en inglés.
Sigue el orden del formulario. `[YOU]` es lo que solo tú puedes responder. Este archivo no lleva datos personales a propósito: está dentro de un repositorio público.

## 01 The project

**Project name**
```
praev
```
**Country / chapter:** Peru

**What are you building? (one or two sentences)**
```
praev seals people's probability forecasts on Stellar before an event happens and scores them against a pre-agreed official source, so anyone can check who to trust and on what. It is not gambling: nobody stakes money on an outcome.
```
**Website, repo or demo (optional)**
```
https://github.com/devmondoss/praev · https://praev.vercel.app · demo video: https://youtube.com/shorts/8jf1m5SwVTQ
```

## 02 The team
Main contact (el primero de la lista): Full name, Email, Telegram, Role. `[YOU]` Rol sugerido: *Engineering / technical*.

## 03 Is your project a fit?

| Campo | Respuesta |
|---|---|
| How does your team take part in the Peru chapter? | `[YOU]` Elige la que sea cierta. El Chapter Lead evalúa si es "activa" |
| Chapter Lead or ambassador you worked with | `[YOU]` |
| Are you building on Stellar? | **Yes, we already build on Stellar** |
| What stage? | `[YOU]` "Idea or prototype" si ninguna persona real lo ha probado; "MVP with test users" solo si la hubo |
| Talked to potential users? | `[YOU]` Solo con evidencia que puedas mostrar. "Not yet" es válido |
| Received an Instaward before? | **No, this would be the first** |
| Can your team dedicate itself over the next 30 days? | `[YOU]` |

## 04 The proposal (SOW)

- **GitHub repository:** `https://github.com/devmondoss/praev`
- **Team Stellar wallet (G…):** `[YOU]` Dirección pública de una wallet tuya que **exista en Mainnet** (el premio es en XLM). No uses las llaves curador, resolvedor ni agente, ni la tesorería de patrocinios. Nunca pegues una semilla ni una clave secreta
- **Requested amount (USD):** `5000`
- **Suggested sprint start date:** `[YOU]`
- **SOW file:** sube `instawards/SOW_praev_varianteA.docx`
- **Other documents (optional):** `https://github.com/devmondoss/praev/blob/main/docs/evidencias-stellar.md`

**Problem statement & objective**
```
praev's v1 Soroban contract enforces roles, time windows and final states, but it only sees a hash of each forecast. Checking the reveal and computing the score happen on praev's server, and the outcome depends on one resolver key per question. In 30 days we move those three points into the contract, so a forecaster's Brier score is computed and read on the Stellar ledger.
```

**Deliverable 1: what you will deliver**
```
New Soroban contract v2 with a binary commitment, a permissionless `reveal` that verifies it on-chain, and `score` / `get_profile` that compute the Brier loss per account and mode in integer arithmetic and count sealed, revealed and scored forecasts. An ADR first, because it changes the commitment semantics.
```
**Deliverable 1: evidence**
```
Public commits and `cargo test` output (including negative and anti-copy tests); Testnet transactions for deploy, reveal and score; rejected cases shown by tests and simulation output; the on-chain profile equals the score recomputed independently off-chain.
```

**Deliverable 2: what you will deliver**
```
A fixed 3-member committee (2 approvals on the same outcome and evidence resolve), INVALID by `expire` if there is no quorum, and a curator that is a native Stellar multisig account (2 of 3). Two of the three committee members will be people outside the praev team, each with their own key; their addresses are fixed in week 1.
```
**Deliverable 2: evidence**
```
Negative authorization tests per role; Testnet transactions of two approvals resolving a question, an expiry without quorum and a question created with two curator signatures; a written key-compromise table.
```

**Deliverable 3: what you will deliver**
```
Adapt sealing, indexer and public verifier to v2, and run the first real-wallet cycle with two real wallets. Includes 30 days of hosting and database.
```
**Deliverable 3: evidence**
```
Demo video; T25 record with date, commit and result (it is NOT RUN today); transaction hashes; verifier page showing a match for a v2 question; updated docs.
```

**Out of scope**
```
Mainnet and any mainnet cost; external audit; payments of any kind, rewards, payouts, tokens or financial products; several AI agents; automatic resolution for every data source; committee rotation, disputes or a resolver network; migration of v1 questions; marketing and user acquisition.
```

**Budget per deliverable** (deben sumar lo pedido)
```
Deliverable 1: USD 1,900. Deliverable 2: USD 1,200. Deliverable 3: USD 1,900 (USD 1,600 development, USD 300 infrastructure). Total: USD 5,000. Engineering hours and infrastructure only.
```
`[YOU]` Ajusta a tus horas y a tu costo real de infraestructura. Si cambias un monto, cámbialo también en el Word.

**Week 1**
```
ADRs and test vector; multisig curator check; real-wallet baseline on v1; contract v2 `reveal`.
```
**Week 2**
```
`score`, `get_profile`, committee `approve` and `expire`; negative tests; Testnet deployment and full committee cycle.
```
**Week 3**
```
Adapt sealing, reveal job, indexer and verifier to v2.
```
**Week 4**
```
Full v2 cycle with two real wallets; key documentation, evidence pack, demo video and final report.
```

**What comes after the sprint?** Marca: *Apply for a follow-on Instaward (if eligible)* y *Apply to SCF Build Award*.

**What have you contributed to the Ambassador chapter? (optional)** `[YOU]` Solo lo que hiciste de verdad.

## Acknowledgments
Marca los 7. El sexto (KYC y elegibilidad): mayor de 18 años y sin residencia en una jurisdicción sancionada. Léelo en las reglas antes de marcarlo.

## Antes de pulsar Submit
- [ ] Todo en inglés.
- [ ] Los tres montos suman lo pedido.
- [ ] La wallet es tuya, existe en Mainnet y no es una llave operativa.
- [ ] No afirmas usuarios, entrevistas ni actividad en el capítulo que no puedas mostrar.
- [ ] Los dos miembros externos del comité: hablas con ellos esta semana. El texto ya dice "will be", no "are".
- [ ] El repositorio abre en una ventana privada.
- [ ] Guarda la captura o el correo de confirmación.

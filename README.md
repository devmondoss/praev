# praev

**Anticipa lo que importa.**
Pronósticos que se sellan antes y se comprueban después.

praev convierte hechos con consecuencias reales en preguntas que se responden con sí o no. Antes de que ocurran, personas (con un agente de IA como rival) dicen qué tan probable lo ven y por qué. Cada pronóstico queda sellado, una fuente pactada de antemano decide quién acertó, y con el tiempo se ve **a quién creerle y en qué**.

| 1. Antes | 2. Al cierre | 3. Después |
|---|---|---|
| Eliges una pregunta con regla, fuente y fecha congeladas. Sellas tu probabilidad y tus razones en Stellar | Los pronósticos se revelan a la vez. Nadie pudo copiar ni cambiar el suyo | La fuente oficial resuelve. Cualquiera lo comprueba desde su navegador y el historial de cada quien se actualiza |

<p align="center">
  <a href="https://youtube.com/shorts/8jf1m5SwVTQ">
    <img src="https://img.youtube.com/vi/8jf1m5SwVTQ/maxresdefault.jpg" alt="praev demo video: the browser re-computes every hash against the Stellar contract" width="520">
  </a>
  <br>
  <b>▶ Watch the demo (under 3 minutes)</b> · <a href="https://youtube.com/shorts/8jf1m5SwVTQ">youtube.com/shorts/8jf1m5SwVTQ</a>
</p>

**El primer caso (MVP):** ¿Subirá el dólar? ¿Lloverá en Piura? ¿Seguirá la alerta de El Niño Costero? Preguntas sobre el Perú que resuelven fuentes como el BCRP, SENAMHI y ENFEN.

**Para quién:** para quien tiene que decidir antes de que algo ocurra (por ejemplo, alguien que debe pagar en dólares la próxima semana) y para quien sabe anticipar y quiere demostrarlo. Leer y verificar es gratis y sin cuenta.

**App:** [praev.vercel.app](https://praev.vercel.app) · **Contrato en testnet:** [`CD6NNKKS…KY5X`](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X)

> **Sin apuestas.** (1) Nadie pone dinero sobre un resultado. (2) Los pagos de prueba (patrocinar una pregunta, agradecer un pronóstico) tienen precio fijo y no dependen de quién acierte. (3) praev no custodia fondos y todo corre en Stellar Testnet.

## Pruébalo en 2 minutos

Leer y verificar no requiere wallet.

1. Abre [praev.vercel.app](https://praev.vercel.app), pasa o salta la introducción de tres pasos y elige una pregunta de «Destacadas».
2. Comprueba un resultado real sin confiar en nosotros: [`/verify`](https://praev.vercel.app/verify/023c01c3-9a87-4e4d-a7ff-6d72d2dc3e9a) recalcula los hashes en tu navegador y los compara con el contrato (tipo de cambio del BCRP).
3. Mira un ciclo completo con pronósticos revelados, etiquetado [DEMO](https://praev.vercel.app/q/ebbc4982-f6a8-4d82-9caf-97a41ef44fae), y el [historial](https://praev.vercel.app/makers?modo=DEMO) que deja.
4. Para firmar un pronóstico necesitas una wallet de Stellar en **Testnet** (Freighter, hoy llamada Varial, xBull, LOBSTR…); la app ofrece XLM de prueba si tu cuenta no tiene. La firma con wallet real aún figura como no probada de punta a punta (ver [Limitaciones](#limitaciones-a-la-fecha-de-entrega)).

**Video demo (≤ 3 min):** [youtube.com/shorts/8jf1m5SwVTQ](https://youtube.com/shorts/8jf1m5SwVTQ)

**Premios y financiación previos:** ninguno. praev no ha ganado premios en hackatones o buildathons anteriores ni ha recibido financiación del Stellar Community Fund (SCF) ni un Instaward; es la primera vez que se presenta.

## Problema

1. **Nadie rinde cuentas.** Alguien dice "riesgo alto" y meses después nadie comprueba si acertó.
2. **Quien sí sabe anticipar no puede demostrarlo.** Los aciertos se recuerdan y los errores se olvidan; no hay un historial que nadie pueda reescribir.
3. **La probabilidad no llega a la decisión.** "Alto, medio o bajo" no dice cuándo actuar, y casi nadie registra qué decidió con qué información.

## Solución

| Qué hace praev | Cómo |
|---|---|
| Preguntas que se pueden resolver | Regla, fuente y fecha congeladas antes de que nadie responda |
| Pronósticos sellados | Probabilidad, razones y qué haría cambiar de opinión; ocultos hasta el cierre |
| Historial verificable | Error (Brier), aciertos y comparación con la frecuencia histórica y con la IA, recalculables por cualquiera |
| Apoyo para decidir | Consenso al cierre, umbral de acción y registro de lo que se decidió |

El detalle del modelo de negocio, segmentos e hipótesis por validar está en el [Lean Canvas](docs/00-foundation/08-lean-canvas.md).

## Cómo funciona

```text
 QUIEN DECIDE              QUIENES PRONOSTICAN                praev / Stellar              FUENTE OFICIAL
 propone la pregunta ──▶   probabilidad y razones      ──▶    sella el compromiso   ──▶    resuelve con la
 (decisión en juego)       (personas y un rival IA)           (oculto hasta el cierre)     regla pactada
        ◀──── consenso al cierre ◀──── pronósticos revelados ◀──── resultado y puntaje ◀────┘
```

| Rol | Qué hace |
|---|---|
| Visitante | Lee preguntas, pronósticos revelados, historiales, evidencia y verificador sin cuenta |
| Quien decide | Propone una pregunta con su contexto, firmada con su wallet; recibe el consenso al cierre y registra su decisión |
| Quien pronostica | Arma su pronóstico, lo sella con su wallet y puede actualizarlo hasta el cierre; construye su historial |
| Rival de IA | Sella su propio pronóstico con su cuenta, como vara de medir; también resume evidencia, sin sugerir probabilidades |
| Curador | Revisa las propuestas y publica la pregunta con su especificación |
| Resolvedor | Aplica la regla a la evidencia oficial y firma el resultado |

En el código y en la documentación técnica, **tesis** es un pronóstico con sus fundamentos, **maker** es quien pronostica y **taker** es quien decide.

## Por qué Stellar

La pregunta que guía el diseño es **"¿seguiría existiendo praev sin Stellar?"**. Como SaaS cerrado bastaría una base de datos con firmas. Pero praev promete que **cualquiera puede verificar el historial de quien pronostica sin confiar en praev**, que nadie (ni praev) puede cambiar un pronóstico después de sellarlo, y que ese historial pertenece a su autor. Eso exige un registro neutral, público, barato y rápido. Ahí Stellar no es decoración: es la capa de confianza.

### Función por función

| Función | Qué aporta Stellar / Soroban | Cuándo ocurre | Por qué encaja |
|---|---|---|---|
| **Identidad (praev ID)** | Cuenta Stellar como identidad técnica; `require_auth` garantiza que solo el titular firma | Al conectar la wallet y en cada acción de escritura | Nadie puede publicar a nombre de otro; la reputación sigue a la dirección y no a una cuenta en nuestra base de datos |
| **Publicar la pregunta** | `create_question` registra el hash de la especificación, los tiempos estructurados (cierre, ventana de observación, resolución), el resolvedor y el modo LIVE/DEMO | Cuando el curador abre la pregunta | Las reglas quedan congeladas y fechadas antes de que nadie pronostique; el verificador compara la especificación publicada con la cadena |
| **Pronóstico sellado** | `submit_forecast` guarda solo el **compromiso** del pronóstico (hash con sal de probabilidad y fundamentos), con versiones (`seq`) solo hacia adelante | Desde la apertura hasta el cierre | Prueba qué creía cada persona **antes** del resultado sin revelarlo antes del cierre: nadie copia y nadie edita. Con un ledger cada ≈5 s y fees mínimos, actualizar un pronóstico cuesta casi nada |
| **Cierre y revelado** | El timestamp del ledger es el reloj autoritativo; el contrato rechaza compromisos en `t ≥ closesAt` | Automático, sin keeper | Nadie, ni siquiera praev, puede colar un pronóstico tarde. Al cierre cada pronóstico revelado se compara con su compromiso; como el número de compromisos es público, uno ocultado se nota |
| **Resolución** | `resolve` exige la firma del resolvedor asignado, solo dentro de su ventana, y guarda resultado + hash de evidencia; el estado terminal es inmutable. El contrato impide que el resolvedor pronostique | Tras la ventana de observación | Separa a quien pronostica de quien decide la verdad y deja constancia pública de qué evidencia se usó |
| **Historial** | Eventos tipados (`#[contractevent]`) con cada pregunta, compromiso y resolución | Tras cada resolución | Brier, acierto, calibración y P&L de decisión se recalculan off-chain desde registros públicos; no existe una tabla de reputación editable por un administrador |
| **Verificación pública** | RPC y exploradores públicos (Stellar Expert, Stellar Lab) | En cualquier momento, sin cuenta | Un tercero descarga la evidencia, recalcula los hashes y compara con la cadena: coincide, no coincide o no disponible |
| **Rival de IA** | El agente sella su pronóstico con su propia cuenta; el payload incluye modelo, proveedor, versión del prompt y fecha de corte | Cuando el agente pronostica | Humanos e IA compiten bajo las mismas reglas y el mismo sellado; el historial de un modelo es auditable y una versión nueva no hereda el previo |
| **Pagos (ADR-043)** | Pago clásico en testnet de XLM o USDC de Circle. El servidor arma la tx, la wallet del pagador la firma y Horizon confirma monto, activo, destino y memo. Patrocinio a una cuenta pública, o propina directa a quien pronosticó | Al patrocinar una pregunta o agradecer un pronóstico ya sellado | Precio fijo, sin custodia y sin depender del resultado. El reparto por reputación previa sigue pendiente |
| **Acceso desde Latinoamérica (futuro)** | Anchors y SEP-24 para entrar y salir de moneda local; costos por transacción de fracciones de centavo | Al escalar la capa comercial y los pagos | Hace viable cobrar y pagar montos pequeños en la región sin la fricción de la banca tradicional |

### Lo que Stellar no prueba

Stellar demuestra **integridad, orden y autorización**: quién publicó qué, cuándo, bajo qué regla y con qué evidencia, sin reescritura silenciosa. **No demuestra que el hecho sea verdadero**: un resolvedor podría mentir, y por eso la resolución declara su fuente y su autoridad, y en el futuro tendrá comités y disputas. Tampoco usamos un oráculo de precios como Reflector (SEP-40) como juez: cada pregunta pacta de antemano una fuente oficial concreta (por ejemplo, el tipo de cambio interbancario que publica un banco central para un día), y muchas preguntas (lluvia, vedas, regulación) ni siquiera son precios. Un oráculo on-chain podría sumarse en el futuro como fuente adicional.

## Integración con Stellar / Cómo verificar

praev usa Stellar de dos maneras, las dos en **testnet** (no hay mainnet ni tokens propios):

1. **Registro.** El contrato Soroban guarda preguntas, compromisos de pronósticos y resoluciones.
2. **Pagos.** Una transferencia clásica de XLM o de USDC de Circle, firmada por quien paga. No es una apuesta: el precio es fijo y no depende del resultado. praev no custodia los fondos.

El detalle de los pagos (precios, memo, trustline, rutas) está en [docs/06-stellar/07-payments.md](docs/06-stellar/07-payments.md). La auditoría de la integración, con las 35 transacciones del contrato, está en [docs/evidencias-stellar.md](docs/evidencias-stellar.md).

### Qué hay en la cadena y qué no

| En la cadena | Fuera de la cadena (PostgreSQL) |
|---|---|
| Pregunta: hash de la especificación, resolvedor, modo y tiempos (`create_question`) | Texto de la pregunta, regla y bytes de la especificación |
| Pronóstico: solo el compromiso `SHA-256(tesis + sal)`, firmado por su autor (`submit_forecast`) | El pronóstico, oculto hasta el cierre |
| Resolución: SÍ/NO/INVÁLIDA + `evidence_hash` (`resolve` / `invalidate`) | Bytes de la fuente oficial y el manifest |
| Pago: monto, activo (XLM nativo o USDC de Circle), origen, destino y memo hash que cita la pregunta, la propuesta o la persona | El recibo (`payments`): estado, ledger y el texto cuyo hash es el memo. No hay saldo custodio |
| Eventos del contrato, reloj del ledger, autorización por rol | Reputación (Brier, skill…), recalculable desde los datos públicos. Los pagos no entran al score |

USDC de testnet, emisor de Circle verificado el 4 dic 2026: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`. No es el USDC de mainnet. No tiene valor real. Hace falta una línea de confianza en quien paga y en quien recibe.

### Contrato y cuentas

- **Contrato `PraevRegistry`:** [`CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X`](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X) (`contracts/praev-registry/src/lib.rs`).
- **Wasm:** `6d63f17913cdba2677cc2fc508b5563a2f32f96296ab111f80e713fd6020bab0` (`deployment.json`).
- **Subida y despliegue (28 nov 2026):** [`b9e71322…`](https://stellar.expert/explorer/testnet/tx/b9e71322984323ac894fd31d5289f176a63913cb2bc8c66b955e2afdf8f322dd) y [`46f0bfde…`](https://stellar.expert/explorer/testnet/tx/46f0bfdedd7cbfcb822c9df78b1d1b1f71d1a4355090180cf955f60aa1f35ef9).
- **Cuentas operativas:** curador `GBM6H4HBGNXGNKM4BX32CC3TCH6ALKDTAFRTNMBNSHB34ZSQL4QGBUPU`, resolvedor `GAN5CFF43LTYGVV46YBFD3ICYVWWCXDS2GLI3J3AHF3FQC3ZCR52257G`, agente `GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK`. La tesorería de los patrocinios es `PRAEV_TREASURY_ADDRESS` (pública, no va en el repo).

### Transacciones clave del registro

| Qué | Transacción |
|---|---|
| Pregunta DEMO creada (1 dic) | [`98939d72…`](https://stellar.expert/explorer/testnet/tx/98939d7232f6593c32b13e3b57ab9abc63e3c370aa5ca4d3be80607dd262ab0a) |
| Pronóstico sellado (cuenta técnica) | [`0bdca58e…`](https://stellar.expert/explorer/testnet/tx/0bdca58ea0506cfc5a95b21d4a88e7ce8c57ff03d0b5eab9b5ae9be9fe025676) |
| Pronóstico del agente de IA | [`afd121cb…`](https://stellar.expert/explorer/testnet/tx/afd121cb003f7d08134b8af0d2f620790fd84bfa27ea192ec3097b3bfcfe0259) |
| Resolución DEMO (SÍ) | [`4f15be46…`](https://stellar.expert/explorer/testnet/tx/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2) |
| Resolución LIVE con SENAMHI (lluvia en Chulucanas, SÍ) | [`ef294b79…`](https://stellar.expert/explorer/testnet/tx/ef294b79045bc68a633d579898ba3f7b57fd4914fff1bfb511a5e2ba0a80c7c9) |
| Pronóstico del agente en una pregunta LIVE | [`6aff7a60…`](https://stellar.expert/explorer/testnet/tx/6aff7a60f4afad9aa38831477744cd75455b65a91d313639de01a79085a2c4bf) |

Los pagos de evidencia (cuentas generadas para la prueba, 10 XLM y 1 USDC) se listan en [docs/evidencias-stellar.md](docs/evidencias-stellar.md), al final. No están en la base de producción: el script no usa las llaves ni Postgres del operador.

### Cómo verificarlo sin confiar en praev

```bash
CID=CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X

# 1) Eventos del contrato, leídos de la red
curl -s "https://api.stellar.expert/explorer/testnet/contract/$CID/events?limit=200" | jq '._embedded.records | length'

# 2) Una transacción del registro: éxito, firmante y hora (resolución DEMO)
curl -s https://horizon-testnet.stellar.org/transactions/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2 \
  | jq '{successful, ledger, created_at, source_account}'

# 3) La prueba de praev y su hash de evidencia
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq '.receipts.resolution, .specHash'
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq -r .manifestBytesB64 | base64 -d | shasum -a 256
#    → 6f2e314347540f7f8d5e9a95bb62c333a591d45c3cc154aac14c9112a1e178f7

# 4) Un pago real de testnet (patrocinio de 10 XLM, 4 dic 2026): éxito, activo, monto, destino y memo
curl -s https://horizon-testnet.stellar.org/transactions/ce299fe3c6cd44a51cd0137c625e542b812491ae41aa84c629f348176fc0c189 | jq '{successful, memo_type, memo, source_account}'
curl -s https://horizon-testnet.stellar.org/transactions/ce299fe3c6cd44a51cd0137c625e542b812491ae41aa84c629f348176fc0c189/operations | jq '._embedded.records[] | {type, asset_type, asset_code, asset_issuer, amount, from, to}'

# 5) El emisor de USDC de Circle en testnet existe
curl -s "https://horizon-testnet.stellar.org/assets?asset_code=USDC&asset_issuer=GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5" | jq '._embedded.records | length'

# 6) Wasm y pruebas del contrato
stellar contract fetch --id $CID --network testnet --out-file praev.wasm && shasum -a 256 praev.wasm
#    → 6d63f17913cdba2677cc2fc508b5563a2f32f96296ab111f80e713fd6020bab0
cargo test --locked --manifest-path contracts/Cargo.toml
```

También puedes abrir <https://praev.vercel.app/verify/ebbc4982-f6a8-4d82-9caf-97a41ef44fae>: el navegador consulta el contrato en el RPC público y recalcula la especificación, los compromisos y los hashes, sin wallet.

## Evidencia verificable (Stellar Testnet)

Contrato `PraevRegistry`: [`CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X`](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X). El ID, el hash del Wasm, las transacciones de subida y despliegue y el commit compilado están en [`deployment.json`](deployment.json).

**Ciclo DEMO completo (1 dic 2026)**, pregunta `ebbc4982-f6a8-4d82-9caf-97a41ef44fae` (simulación técnica, etiquetada):

| Paso | Transacción |
|---|---|
| Pregunta creada | [`98939d72…`](https://stellar.expert/explorer/testnet/tx/98939d7232f6593c32b13e3b57ab9abc63e3c370aa5ca4d3be80607dd262ab0a) |
| Pronóstico humano (de prueba) sellado | [`0bdca58e…`](https://stellar.expert/explorer/testnet/tx/0bdca58ea0506cfc5a95b21d4a88e7ce8c57ff03d0b5eab9b5ae9be9fe025676) |
| Pronóstico del rival de referencia (ficticio) sellado | [`afd121cb…`](https://stellar.expert/explorer/testnet/tx/afd121cb003f7d08134b8af0d2f620790fd84bfa27ea192ec3097b3bfcfe0259) |
| Resolución YES (12 + 16 = 28 mm > 25) | [`4f15be46…`](https://stellar.expert/explorer/testnet/tx/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2) |

Al cierre los pronósticos se revelaron (mediana 6500, humano 7000) y el perfil salió con Brier 0,090 y 0,160, los ejemplos exactos del [documento de reputación](docs/04-domain/10-reputation.md).

**Compruébalo sin confiar en praev:**

```bash
# La prueba completa: spec, recibos y manifest de resolución
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq '.receipts.resolution, .specHash'
# SHA-256 del manifest = evidence_hash anclado en la cadena
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq -r .manifestBytesB64 | base64 -d | shasum -a 256
```

O abre https://praev.vercel.app/verify/ebbc4982-f6a8-4d82-9caf-97a41ef44fae: tu navegador recalcula los hashes y los compara con el contrato.

**Preguntas LIVE** con fuentes oficiales (BCRP para el tipo de cambio, SENAMHI para la lluvia de Chulucanas) y su ancla histórica: ver [`/api/v1/questions?mode=LIVE`](https://praev.vercel.app/api/v1/questions?mode=LIVE).

**Estado del proyecto:** [docs/09-execution/08-status.md](docs/09-execution/08-status.md). **Guía para pronosticar:** [docs/01-product/11-maker-guide.md](docs/01-product/11-maker-guide.md).

## Arquitectura

Monolito modular en Next.js. `src/domain` no toca la red ni la base. `src/server` prepara las transacciones, las envía solo si la firma coincide con el hash que calculó, y proyecta los eventos del contrato a PostgreSQL. El navegador firma con la wallet. praev no ve esa clave ni la de las cuentas operativas (esas viven en el keystore de stellar-cli, en la máquina de quien opera).

```mermaid
flowchart LR
  U[Navegador] --> W[Next.js UI y API]
  U --> K[Wallet]
  K --> R[Soroban RPC testnet]
  K --> H[Horizon testnet]
  W --> P[(PostgreSQL)]
  W --> R
  W --> H
  R --> C[Contrato PraevRegistry]
  H --> Pay[Pagos XLM y USDC]
  O[CLI del operador] --> R
  O --> S[Fuentes oficiales]
```

| Capa | Qué guarda |
|---|---|
| Contrato Soroban | Hash de la pregunta, compromiso del pronóstico, resultado y hash de la evidencia. No guarda la probabilidad ni fondos |
| Horizon | El pago en sí: XLM o USDC, de la cuenta del usuario a la tesorería o a quien pronosticó, con un memo que apunta a la pregunta o a esa persona |
| PostgreSQL | Texto de la pregunta, pronósticos hasta el cierre, bytes de la fuente, recibos e intents. Los pagos confirmados, con hash y estado, sin saldos custodios |
| Navegador | La firma y, para quien decide, el registro de decisión local |

La lectura es pública. La escritura humana se firma. Una transacción se da por confirmada solo después de `SUCCESS` en la red y de comprobar el evento o el pago esperado.

## MVP — Stellar Codember Perú 2026

El MVP demuestra el ciclo completo en Stellar Testnet. El catálogo de producción tenía el 4 dic 2026 **148 preguntas (144 LIVE y 4 DEMO) en las 11 macrocategorías de la [taxonomía](docs/04-domain/12-categories.md)** (economía y finanzas, clima, materias primas y energía, regulación, logística y comercio, peligros naturales, sociedad, agroalimentario, redes y tecnología, pesca y salud), con fuentes oficiales como BCRP, SENAMHI, APN, IGP, ENFEN, SUNAT, MINSA-CDC y NOAA CPC (cifras de la API pública). Solo **5 estaban resueltas** (2 LIVE y 3 DEMO): la resolución la firma un operador con la fuente oficial, y el número exacto a la fecha de entrega se declara en el video y en la evidencia.

Los casos con más historial de fuente son el tipo de cambio diario del BCRP y la lluvia horaria de una estación oficial del SENAMHI, porque responden en vivo y resuelven en 1–3 días.

| Incluido (P0) | Más adelante (P1) |
|---|---|
| Contrato Soroban `PraevRegistry` en testnet con pronósticos sellados, y pagos de patrocinio y propina en XLM y USDC de Circle (testnet, sin custodia ni pozo) | Reparto de ese pago entre quienes pronostican según la reputación previa |
| Catálogo LIVE de 11 categorías con fuente oficial, y un escenario DEMO etiquetado | Resolución automática para todas las fuentes (hoy la firma un operador) |
| Pronóstico estructurado con wallet, recibo de sellado y revelado al cierre | Varios agentes de IA compitiendo |
| Rival de IA y brief de evidencia vía LLM (pipeline y validación construidos; hay una corrida real con `claude-sonnet-5-5` entregada por el operador, ADR-040; la vía automática con OpenRouter sigue sin probarse porque falta la clave) | Consenso ponderado por reputación |
| Historial con métricas y verificador público | Credencial portable |
| Propuesta de preguntas y registro de decisiones local | Decisiones en servidor con autenticación |

## Limitaciones (a la fecha de entrega)

- **Solo testnet.** No hay mainnet, ni tokens propios, ni apuestas, ni custodia. Hay pagos de prueba en XLM y USDC de Circle (patrocinio y propina, precio fijo, sin valor real y sin depender del resultado). El reparto entre quienes pronostican según su historial previo todavía no está.
- **La firma con una wallet real aún no se ha probado de punta a punta.** El flujo preparar → firmar → enviar → confirmar está probado con una wallet simulada en testnet; la prueba con una extensión es el caso T25 de la [matriz de pruebas](docs/08-quality/03-tests.md) y figura como NOT RUN hasta que se ejecute.
- **Los pronósticos sellados hasta ahora son de cuentas técnicas del equipo**, no de personas reales; el historial y el consenso solo cobran sentido con gente real (se invitan con la [guía](docs/01-product/11-maker-guide.md)). Los casos DEMO están etiquetados y no cuentan en rankings reales.
- **La vía automática del rival de IA sigue sin probarse** porque falta la clave de OpenRouter; hay una corrida real con `claude-sonnet-5-5` entregada por el operador y validada igual (ADR-040). El pipeline (ids de evidencia admitidos, corte temporal, abstención) se prueba con un modelo falso, y el rival de los DEMO es ficticio y está etiquetado.
- **El resolvedor es un operador explícito**, no una red descentralizada: calcula la regla sobre una fuente oficial, guarda los bytes exactos y ancla su hash, y el verificador los recalcula; un operador comprometido podría mentir. Comité y disputas son P1.
- **La resolución es manual** (un comando local con las llaves del equipo): sin cron, las preguntas que vencen esperan hasta la siguiente corrida.
- **Sin CSP completa ni límite por IP** (decisión razonada en [seguridad](docs/08-quality/01-security.md)); sin auditoría externa.
- **Sin pruebas de navegador automatizadas** ni prueba con lector de pantalla en un dispositivo real; el P&L de decisión vive en el navegador de quien decide y no se muestra en el perfil.
- **Fuentes:** se resuelven con adaptador las series del BCRP y las estaciones del SENAMHI; en las demás el operador lee la fuente oficial. Las fuentes publican con retraso y pueden revisar datos.

## Qué no es

- No es un mercado de predicción ni de apuestas, ni Polymarket ni Kalshi: aquí nadie pone dinero sobre el resultado y ningún pago depende de quién acierte.
- No es un agregador de APIs ni un pronóstico de IA: las fuentes solo resuelven y la IA es una herramienta y un rival; el centro es el juicio de personas reales.
- No sustituye las alertas oficiales ni la asesoría profesional: informa decisiones, no las toma.
- No afirma precisión superior ni ahorros medidos. El MVP demuestra que el ciclo es íntegro y verificable.

## Business model and FAQ (in English)

*Written in English for reviewers; the rest of this README is in Spanish. Everything marked "hypothesis" has not been validated with users. Details: [docs/00-foundation/09-ideas-modelo-de-negocio.md](docs/00-foundation/09-ideas-modelo-de-negocio.md) and the [Lean Canvas](docs/00-foundation/08-lean-canvas.md).*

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

Next.js (App Router) + TypeScript + Tailwind · PostgreSQL (Supabase) · Rust/Soroban en Stellar Testnet · `@stellar/stellar-sdk` y Stellar Wallets Kit · OpenRouter para el agente de IA, con salida estructurada validada con Zod · Vitest y `cargo test` · despliegue en Vercel.

Las versiones fijadas están en [docs/03-architecture/01-stack.md](docs/03-architecture/01-stack.md).

## Ejecutar en local

Requisitos: Node ≥ 22.12, Rust ≥ 1.91 con el target `wasm32v1-none` y stellar-cli 30.0.1.

```bash
npm ci
cp .env.example .env.local      # completar DATABASE_URL (Supabase o Docker con compose.yaml)
npm run db:migrate
npm run dev                     # http://localhost:3000 · health en /api/v1/health
npm run lint && npm run typecheck && npm test
npm run contract:test && npm run contract:build
npm run contract:info            # lee el contrato desplegado y lo compara con deployment.json
```

Comandos del operador (las llaves `curator`, `resolver` y `agent` viven solo en el keystore de stellar-cli; ver el [runbook](docs/07-engineering/09-operations.md)):

```bash
npm run ops:daily                                  # reconcilia, resuelve lo vencido y publica por delante
# con PRAEV_LOCAL_OPS=1 en .env.local, el panel http://localhost:3000/operacion activa/desactiva la ejecución automática mientras la app local esté encendida
npm run question:fx   -- --date 2026-12-07 --threshold 3.470   # spec de tipo de cambio  → questions/live/
npm run question:rain -- --date 2026-12-07 --threshold 1       # spec de lluvia (Chulucanas)
npm run question:create  -- questions/live/<archivo>.json      # publica con su ancla
npm run question:bulk -- --dry-run                 # valida data/questions/catalogo-2026-12.json (123)
npm run question:bulk                              # crea el catálogo; omite id o título ya creado
npm run question:resolve -- <questionId>           # preview, confirmación y firma del resolvedor
npm run chain:reconcile                            # eventos del contrato → base (cursor real de getEvents)
npm run demo:seed                                  # ciclo DEMO: pregunta a +15 min con dos pronósticos sellados
npm run wallet:sim -- <questionId> <identidad>     # simula una wallet: prepare → firma → submit
npm run payment:e2e                                # dos pagos reales en testnet (cuentas nuevas; no usa llaves del operador)
npm run agent:brief -- <questionId>                # brief de evidencia (requiere OPENROUTER_API_KEY)
npm run agent:forecast -- <questionId>             # rival de IA; `--fixture` solo en preguntas DEMO
npm run proposal:review -- list                    # propuestas de preguntas
```

La base es Supabase (PostgreSQL): la app usa la URL *pooled* (puerto 6543) y los scripts del operador la de sesión (puerto 5432); RLS está activado en todas las tablas (ADR-054). El detalle está en [06-env](docs/07-engineering/06-env.md) y la carga del catálogo en el [runbook](docs/07-engineering/09-operations.md).

App desplegada: https://praev.vercel.app

## Documentación

Empieza por [AGENTS.md](AGENTS.md), el [scope](docs/02-mvp/01-scope.md), el [plan Scrum](docs/09-execution/06-scrum.md), el [product backlog](docs/09-execution/07-product-backlog.md) (con el [estado y el reparto de trabajo](docs/09-execution/08-status.md)) y las [decisiones (ADRs)](docs/10-decisions/01-adrs.md).

| Carpeta | Contenido |
|---|---|
| [00-foundation](docs/00-foundation) | Visión, principios, impacto, región, negocio, síntesis de la investigación, Lean Canvas |
| [01-product](docs/01-product) | Usuarios, recorridos, navegación, sistema visual, pantallas, copy y accesibilidad |
| [02-mvp](docs/02-mvp) | Scope, casos iniciales, fixture de demo, criterios de aceptación |
| [03-architecture](docs/03-architecture) | Stack, topología, fronteras de confianza, árbol del repo |
| [04-domain](docs/04-domain) | Pregunta, ciclo de vida, relevancia, tesis sellada, evidencia, consenso y ancla, exposición, decisión, oráculo, perfil del maker, identidad, categorías |
| [05-ai](docs/05-ai) | Agente de IA (brief y rival), esquema de salida, evaluación y leakage |
| [06-stellar](docs/06-stellar) | Red, interfaz del contrato, storage y eventos, hashes, wallet, prueba on-chain, pagos |
| [07-engineering](docs/07-engineering) | SQL, API, errores, reconciliación, fuentes de datos, entorno, setup, despliegue |
| [08-quality](docs/08-quality) | Seguridad, privacidad, pruebas, fixtures, CI |
| [09-execution](docs/09-execution) | Plan Scrum, product backlog (épicas e historias), sprints, calendario, guion de demo, checklist Codember, definition of done |
| [10-decisions](docs/10-decisions) | ADRs, preguntas abiertas, fuentes |

La investigación de base está en [research/](research/README.md). Las versiones anteriores de la documentación se conservan en [archive/](archive/README.md) como historial de decisiones; el historial de git de `archive/` y de `research/` empieza el 26 nov 2026.

## Equipo

| Integrante | GitHub | Rol |
|---|---|---|
| devmondoss | [@devmondoss](https://github.com/devmondoss) | Desarrollo completo: producto, contrato Soroban, backend, interfaz y operación (en pair programming con Claude Code) |

## Uso de IA

La investigación (informes Deep Research) y la documentación se elaboraron y organizaron con asistencia de herramientas de IA, entre ellas Claude Code y Cursor. El equipo revisa y es responsable del contenido. El código se escribe en pair programming con Claude Code y lo revisa y commitea el equipo; los PR #1 (pagos en testnet) y #2 (catálogo de diciembre) los prepararon agentes en la nube de Cursor (el commit del PR #2 lo declara con `Co-authored-by`). Dentro del producto, el agente de IA (brief de evidencia y rival de referencia) usa modelos a través de OpenRouter o, sin clave, la salida de un modelo real entregada por el operador y validada igual (ADR-040): el rival sellado el 3 dic en la pregunta `49184a6c-6331-46f7-8167-ba4f367fe6ad` lo produjo `claude-sonnet-5-5` desde Claude Code y así consta en su procedencia.

## Código previo y de terceros

No hay código previo: todo se escribe durante el periodo oficial de la buildathon (14 nov – 4 dic 2026). Código de terceros:

| Origen | Uso | Licencia |
|---|---|---|
| `create-next-app` 16.4.6 | Scaffold inicial de la app (configuración de Next.js, TypeScript, ESLint y Tailwind), adaptado después | MIT |
| Dependencias npm y crates | Listadas con versión exacta en `package.json` y `contracts/Cargo.toml` | Las de cada paquete |
| `@electric-sql/pglite` 0.5.16 (solo desarrollo) | Postgres en Wasm para los tests de integración de la base | Apache-2.0 |
| Bindings TS del contrato | `src/server/stellar/bindings/`, generados por el CLI de `@stellar/stellar-sdk` 17.4.0 a partir del contrato desplegado | Apache-2.0 |

## Licencia

[MIT](LICENSE). Copyright (c) 2026 devmondoss.

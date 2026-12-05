# Evidencias de la integración con Stellar — PRAEV

**Generado:** viernes 4 dic 2026, ~18:05 (hora de Lima, UTC-5), por lectura de código (commit local `2eb1561`) y consultas **solo de lectura** a endpoints públicos. Sin transacciones, sin claves, sin escrituras.
**Plazo de entrega:** hoy 23:59 Lima.
**Datos on-chain obtenidos de:** Soroban RPC `https://soroban-testnet.stellar.org` (último ledger al consultar: 6 080 297; protocolo 30), Horizon `https://horizon-testnet.stellar.org`, Stellar Expert API, y la API pública de producción `https://praev.vercel.app`. Scripts y salidas crudas en `/workspace/praev-review/verify/` (`chain.mjs`, `chain-out.json`, `txs.py`, `txs.json`, `ttl.py`, `proof-*.json`).

---

## 1. Veredicto

**Sí: la integración con Stellar es real, de punta a punta y verificable por terceros.** No es una maqueta:

- El contrato **existe en testnet y está vivo**, con la misma Wasm que declara `deployment.json`.
- Hay **35 transacciones de contrato, las 35 exitosas** (26 `create_question`, 4 `submit_forecast`, 5 `resolve`), 0 fallidas en las 4 cuentas operativas.
- Lo que la base de datos y la API pública dicen (26 preguntas, 4 tesis selladas, 5 resoluciones) **coincide uno a uno con los eventos de la cadena**.
- Para 3 preguntas cruzadas (DEMO resuelta, LIVE resuelta, LIVE abierta con tesis del agente) coincide además: hash de la especificación, compromiso de cada tesis, y `SHA-256(manifest de evidencia)` = `evidence_hash` anclado en la cadena.
- Las pruebas del contrato **pasan** (`cargo test --locked`: 26 passed, 0 failed, ejecutado hoy en la caja con una copia limpia).

**Lo que sigue siendo honesto decir que NO está completo / probado:**

1. La **firma con una extensión de wallet real nunca se ha ejecutado** (el flujo preparar → firmar → enviar sí funciona con una wallet simulada: 2 txs reales on-chain de la cuenta técnica `GA2WIW…`). Es la brecha n.º 1.
2. **Solo 4 tesis selladas en total y 2 direcciones** (una técnica y la del agente de IA). Cero makers reales.
3. **Usa Stellar como registro (contrato + cuentas + firma), no como medio de pago**: no hay activos, USDC ni pagos (están en P1). Para el criterio "Uso de Stellar" (25 %) esto es un límite que conviene declarar, no ocultar.
4. **Reputación y evidencia completa viven fuera de la cadena** (en Postgres); en la cadena solo van hashes y resultados. Es una decisión de diseño (ADR-014, ADR-026) y verificable, pero no es "todo on-chain".
5. **La resolución es manual** y la hace un **resolvedor centralizado** con llaves en el Mac del operador. Hay 4 preguntas LIVE vencidas sin resolver y el último intento automático falló (timeout de red a la base).
6. **Ventana del RPC:** el historial de eventos del RPC público solo retiene ~7 días; el ledger de despliegue saldrá de esa ventana aprox. el **sáb 5 dic ~08:00 Lima** (ver §4). El estado del contrato y Stellar Expert/Horizon siguen funcionando; pero conviene guardar copia de la evidencia (ya la tienes en este informe y en `verify/`).

---

## 2. Componentes de la integración (código)

Estados: **completo** · **parcial** · **stub** · **falta**. Rutas relativas al repo `praev/`.

| # | Componente | Estado | Evidencia (archivo:línea) | Comentario |
|---|---|---|---|---|
| 1 | Contrato Soroban `PraevRegistry` (6 transiciones + 7 getters) | **completo** | `contracts/praev-registry/src/lib.rs:182` `create_question`, `:255` `submit_forecast`, `:311` `resolve`, `:348` `invalidate`, `:376` `cancel`, getters `:413-463`; `#![no_std]` `:1`; soroban-sdk `=30.0.0` (`contracts/Cargo.toml`) | Verificado en cadena: la Wasm exporta las 12 funciones públicas (ver §3) |
| 2 | Autorización (`require_auth`) por rol | **completo** | `lib.rs:195` (curador), `:262` (forecaster), `:318` y `:350` (resolvedor), `:378` (curador); separación de roles `:197`, `:265` | Tests sin `mock_all_auths` indiscriminado (`test.rs:3`) |
| 3 | Almacenamiento | **completo** | `DataKey` `lib.rs:96-104`; `Question`/`Forecast`/`Resolution`/`Cancellation` `:52-92`; el contrato guarda solo `commitment` (hash), nunca la probabilidad (`:4-6`, `:69-74`) | Append-only por `seq` (`:278-281`), estado terminal inmutable (`:268`, `:320`) |
| 4 | Eventos tipados | **completo** | `lib.rs:107-166` (`q_created`, `forecast`, `resolved`, `invalid`, `cancelled`) | Decodificados hoy: 35 eventos (26 `q_created`, 4 `forecast`, 5 `resolved`) |
| 5 | TTL / `extend_ttl` | **completo** | constantes `lib.rs:15-18`; `extend_all` `:491-499`; constructor `:177`; script `scripts/contract-extend.ts:1-30` (instancia + Wasm) | Verificado: instancia y Wasm con ~29,7 días restantes (§3). El script **no** extiende las entradas por pregunta (se extienden solas al escribir); la más antigua tiene ~23,6 días |
| 3b | Reloj del contrato | **completo** | `env.ledger().timestamp()` en `lib.rs:206`, `:271`, `:326` | Cierre exacto `now >= closes_at` rechazado |
| 6 | Pruebas Rust | **completo** | `contracts/praev-registry/src/test.rs` (26 `#[test]`, 899 líneas) + `test_snapshots/` | **Ejecutado hoy:** `cargo test --locked` → `26 passed; 0 failed` |
| 7 | Despliegue | **parcial** | `deployment.json` (contractId, wasmHash, uploadTx, deployTx, commit `9f4b382`); comando documentado `docs/07-engineering/08-deployment.md:9`; validación `src/lib/stellar/deployment.ts:18` | No hay script de despliegue (se hizo con `stellar contract deploy` a mano) y **no pude reproducir la compilación**: `cargo build` directo exige `stellar contract build` (stellar-cli no está en la caja). Sí verifiqué que el hash del código on-chain = `wasmHash` de `deployment.json` |
| 8 | Bindings TypeScript del contrato | **completo** | `src/server/stellar/bindings/client.ts` (97 líneas), `types.ts` (156), `scripts/contract-bindings.ts` | Generados con el CLI de `@stellar/stellar-sdk` 17.4.0 |
| 9 | SDK y RPC | **completo** | `@stellar/stellar-sdk 17.4.0`, `@creit.tech/stellar-wallets-kit 2.8.0` (`package.json`); RPC `https://soroban-testnet.stellar.org` (`src/lib/env.ts`, `DEFAULT_TESTNET_RPC_URL`); salud + passphrase `src/server/stellar/rpc.ts:28-48` | `/api/v1/health` confirma `rpc: ok` en producción |
| 10 | Red bloqueada a testnet | **completo** | `src/lib/stellar/deployment.ts:18` (`z.literal(TESTNET_PASSPHRASE)`); `src/lib/wallet.ts:65-75` rechaza wallet en otra red | Sin mainnet posible |
| 11 | Wallet del usuario (Stellar Wallets Kit) | **parcial** | conexión `src/lib/wallet.ts:54`; init con módulos Varial, xBull, Albedo, LOBSTR, Hana, Rabet `:26-28`; firma `:78-87`; mensaje SEP-53 `:102-111`; botón `src/components/wallet/wallet-button.tsx` | Código construido; **no probado con una extensión real** (README "Limitaciones", `docs/08-quality/03-tests.md` T25 = NOT RUN). No hay un módulo con el nombre "Freighter" en la lista; los docs hablan de "Varial" (ADR-016): no lo verifiqué |
| 12 | Preparar tesis (servidor construye la tx, el usuario firma) | **completo** | `src/server/forecasts/prepare.ts:60-135`: valida, simula, fija un *intent* con el hash exacto de la tx (`:118-125`), límite 20/10 min por cuenta (`:40`, `:84-92`), verifica `seq` contra la cadena (`:94-98`), margen mínimo antes del cierre (`:43`, `:78`) | La app **nunca** tiene la clave del usuario |
| 13 | Enviar tesis firmada | **completo** | `prepare.ts:145-170`: rechaza fee-bump (`:161`), exige firma (`:162`), exige que el hash coincida con el intent (`:163-165`), idempotente (`:150`); `src/server/stellar/prepare-chain.ts:65-75` (`sendTransaction`, `TRY_AGAIN_LATER`→503, `pollTransaction` 8 intentos, estado `pending` si no confirma); consulta posterior `prepare.ts:190-207` | Comisión y *sequence*: los resuelve el SDK (`AssembledTransaction`: simulación + ensamblado, cuenta leída del RPC); no hay lógica propia de fee-bump ni reintento automático: el cliente re-consulta `/api/v1/transactions/{hash}` |
| 14 | Firma del operador (curador, resolvedor, agente) | **completo** (con límite) | `src/server/stellar/submit.ts:94-111` firma con `stellar tx sign` del keystore (la clave nunca entra al proceso Node); `:137-165` `submitAndConfirm`: compara hash, solo devuelve con `SUCCESS`, un timeout queda `unknown` (nunca "confirmado"); `src/server/stellar/write.ts:181-195` | Límite: requiere stellar-cli y el keystore **en el Mac del operador**; no corre en Vercel |
| 15 | Crear pregunta on-chain + comprobación del evento | **completo** | `src/server/stellar/question-chain.ts:107-143` (exige evento `q_created` con el `id` y `spec_hash` esperados) | 26 `create_question` exitosas |
| 16 | Indexador de eventos → Postgres | **completo** | `src/server/chain/indexer.ts:76-161` (`getEvents` con cursor real, idempotente, conflictos sin avanzar cursor, hueco de retención = error explícito `:44-49`); `refresh.ts:18-53` (reconcilia al leer, sin cron); proyección `src/server/chain/projection.ts` | Reconciliado hoy contra la cadena: 0 diferencias (§4) |
| 17 | Resolución con evidencia anclada | **completo** | `src/server/oracle/resolve.ts:49` `prepareResolution` (usa el reloj del ledger `:53`, `:64`), `:140-175` `executeResolution` guarda bytes de la fuente + manifest en Postgres, firma `resolve`/`invalidate`, **relee la cadena y exige** `evidence_hash` y `outcome` iguales (`:166-171`); `src/server/stellar/resolution-chain.ts:159-212` | En la cadena solo van `outcome` + `evidence_hash`; los bytes de la fuente están en Postgres y se sirven por API (el verificador los re-baja y recalcula el hash) |
| 18 | Fuentes oficiales | **parcial** | adaptadores `src/domain/oracle/adapters/bcrp.ts`, `senamhi.ts`; `src/server/oracle/fetchers.ts` (allowlist) | BCRP (tipo de cambio PE) y SENAMHI (lluvia Chulucanas) funcionan; BCB/BCRA/TRM **faltan** (solo fixtures, decisión documentada) |
| 19 | Verificador en el navegador contra la cadena | **completo** | `src/lib/chain-reader-browser.ts:11-46` (lectura por simulación vía RPC público, sin wallet), `src/lib/verify.ts:83-266`, página `src/app/verify/[id]/page.tsx` | Recalcula spec, compromiso, regla y bytes de la fuente |
| 20 | UI muestra enlaces de transacción / contrato | **completo** | `src/lib/stellar/deployment.ts:39-45` (`explorerTxUrl`, `explorerContractUrl`); recibo de sellado `src/components/question/thesis-form.tsx:222`; lista de tesis `sealed-list.tsx:31`; resolución `resolution-block.tsx:23`; detalle `src/app/q/[id]/page.tsx:237-243`; perfil `src/app/makers/[address]/page.tsx:183`; verificador `verify/[id]/page.tsx:85` | |
| 21 | API pública con recibos on-chain | **completo** | `src/app/api/v1/proof/[id]/route.ts`; `src/server/api/questions.ts:31`, `:77`, `:171` (campo `explorer` + `txHash` + `ledger`) | Probada hoy contra producción (§4) |
| 22 | Rival de IA con cuenta propia en la cadena | **completo** (con matiz) | `src/server/ai/seal.ts:35-45` (misma ruta de sellado, cuenta `agent`, procedencia en el payload) | 2 txs on-chain de la cuenta `GCJ3KM…`. La salida real la entregó el operador (ADR-040); la vía automática con OpenRouter **no está probada** (no hay clave) |
| 23 | Reputación / score | **parcial (por diseño)** | off-chain: `src/domain/reputation/metrics.ts`, `src/server/api/makers.ts:3`; ADR-014 | Se recalcula desde datos públicos de la cadena; no hay contrato de reputación. Con 0 makers reales hoy no hay perfiles LIVE (`/api/v1/makers?mode=LIVE` vacío) |
| 24 | Secreto de la tesis hasta el cierre | **parcial** | compromiso on-chain `lib.rs:69-74`; los bytes (con sal) los guarda el servidor entre `prepare` y el cierre `prepare.ts:100-113`; revelado solo tras el cierre `:213-239` (el reloj es el ledger) | "Sellado" frente al público y frente a otros makers; **el servidor de praev sí ve el texto** antes del cierre (confianza en el operador) |
| 25 | Pagos / USDC / activos / SAC / SEP-24 | **falta** | `docs/06-stellar/07-payments.md` (P1) | Fuera del MVP por decisión (sin custodia ni dinero) |
| 26 | Resolución automática (cron/keeper) | **falta** | `docs/09-execution/05-release.md` ("Operación diaria", manual por diseño, ADR-041); `.praev-local/ops-state.json` | 4 preguntas LIVE vencidas esperan resolución; último intento automático (4 dic 16:58 Lima) falló con `CONNECT_TIMEOUT` a la base |
| 27 | Verificación de código fuente del contrato en el explorador | **falta** | Stellar Expert muestra `validation.status: "unverified"` | No afecta al funcionamiento |

---

## 3. Verificación on-chain (consultada hoy, solo lectura)

**Contrato:** `CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X`
Explorador: https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X

| Comprobación | Resultado |
|---|---|
| El contrato existe y es una instancia Wasm | Sí (`getLedgerEntries` sobre la clave de instancia) |
| Hash de Wasm de la instancia | `6d63f17913cdba2677cc2fc508b5563a2f32f96296ab111f80e713fd6020bab0` = `wasmHash` de `deployment.json` |
| `SHA-256` del código descargado del RPC | = ese mismo hash (12 974 bytes); la Wasm contiene las 12 funciones: `__constructor`, `create_question`, `submit_forecast`, `resolve`, `invalidate`, `cancel`, `get_question`, `get_forecast`, `get_resolution`, `get_cancellation`, `get_latest_seq`, `schema_version` (más `curator`) |
| Almacenamiento de la instancia | `Curator = GBM6H4HBGNXGNKM4BX32CC3TCH6ALKDTAFRTNMBNSHB34ZSQL4QGBUPU` (= `curator` de `deployment.json`), `SchemaVersion = 1` |
| TTL de la instancia | vive hasta el ledger **6 592 896**; último ledger al consultar 6 080 297 → **~29,7 días** (≈ 3 ene 2027, Lima). Última modificación: ledger 5 969 473 |
| TTL de la Wasm | vive hasta el ledger **6 592 897** (**~29,7 días**) |
| TTL de entradas por pregunta (muestras) | pregunta `c8eb71db…` (la más antigua, 28 nov) hasta ledger 6 488 381 (**~23,6 días**); `694b57ec…` 6 542 716 (**~26,8 días**); `d2c31457…` 6 563 618 (**~28,0 días**) |
| Transacción de subida de la Wasm | `b9e71322984323ac894fd31d5289f176a63913cb2bc8c66b955e2afdf8f322dd`, ledger 5 969 470, 2026-11-28 08:03:14 Lima, exitosa ([ver](https://stellar.expert/explorer/testnet/tx/b9e71322984323ac894fd31d5289f176a63913cb2bc8c66b955e2afdf8f322dd)) |
| Transacción de despliegue | `46f0bfdedd7cbfcb822c9df78b1d1b1f71d1a4355090180cf955f60aa1f35ef9`, ledger 5 969 473, 2026-11-28 08:03:29 Lima, exitosa ([ver](https://stellar.expert/explorer/testnet/tx/46f0bfdedd7cbfcb822c9df78b1d1b1f71d1a4355090180cf955f60aa1f35ef9)) |
| Eventos del contrato | **35** (26 `q_created`, 4 `forecast`, 5 `resolved`), leídos con `getEvents` desde el ledger de despliegue; Stellar Expert devuelve los mismos 35 |
| Transacciones de contrato | **35**, todas `successful: true` en Horizon, 1 evento por tx |
| Transacciones fallidas | **0** en las 4 cuentas (Horizon `include_failed=true`): curador `GBM6H4…` 37 txs, resolvedor `GAN5CF…` 6, maker técnico `GA2WIW…` 3, agente `GCJ3KM…` 3 |
| Primera / última tx de contrato | 2026-11-28 08:45:49 Lima / 2026-12-03 16:53:07 Lima (última: `resolved`) |

**Cuentas que firman:** curador `GBM6H4HBGNXGNKM4BX32CC3TCH6ALKDTAFRTNMBNSHB34ZSQL4QGBUPU`, resolvedor `GAN5CFF43LTYGVV46YBFD3ICYVWWCXDS2GLI3J3AHF3FQC3ZCR52257G`, maker técnico (simulación de wallet) `GA2WIWWARGC5CVQTANJC5QBBTHRKIKLHNXRLOZ5YH7JLTF3EUHBKQLQD`, agente IA `GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK`.

### Las 35 transacciones del contrato (hora de Lima)

| # | Hora Lima | Ledger | Función | Evento | Firmó (tx source) | OK | Tx |
|---|---|---|---|---|---|---|---|
| 1 | 2026-11-28 08:45:49 | 5969981 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`d864f0c94a…`](https://stellar.expert/explorer/testnet/tx/d864f0c94ab8e15cce9f14a94cb28546104aa5ae26311df1cfc7b5c3e402b35b) |
| 2 | 2026-12-01 12:13:46 | 6024316 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`98939d7232…`](https://stellar.expert/explorer/testnet/tx/98939d7232f6593c32b13e3b57ab9abc63e3c370aa5ca4d3be80607dd262ab0a) |
| 3 | 2026-12-01 12:13:56 | 6024318 | `submit_forecast` | `forecast` | maker técnico (simulación) `GA2WIW…` | sí | [`0bdca58ea0…`](https://stellar.expert/explorer/testnet/tx/0bdca58ea0506cfc5a95b21d4a88e7ce8c57ff03d0b5eab9b5ae9be9fe025676) |
| 4 | 2026-12-01 12:14:01 | 6024319 | `submit_forecast` | `forecast` | agente IA `GCJ3KM…` | sí | [`afd121cb00…`](https://stellar.expert/explorer/testnet/tx/afd121cb003f7d08134b8af0d2f620790fd84bfa27ea192ec3097b3bfcfe0259) |
| 5 | 2026-12-01 12:25:16 | 6024454 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`fabdd8f94e…`](https://stellar.expert/explorer/testnet/tx/fabdd8f94ecd52e8effc86189b548ee46c21567e802ba1e89ebb2b62f5ff46b0) |
| 6 | 2026-12-01 12:25:41 | 6024459 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`4cab7db7d8…`](https://stellar.expert/explorer/testnet/tx/4cab7db7d81b7d5009f51e53157d11863ee230c7d208780b92bc1bc01ea43ccd) |
| 7 | 2026-12-01 12:25:51 | 6024461 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`f6e9f27a70…`](https://stellar.expert/explorer/testnet/tx/f6e9f27a70e30fca0209f492ba945c601fbe17168a434ba9e82d40ba995576b7) |
| 8 | 2026-12-01 12:31:16 | 6024526 | `resolve` | `resolved` | resolvedor `GAN5CF…` | sí | [`4f15be4626…`](https://stellar.expert/explorer/testnet/tx/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2) |
| 9 | 2026-12-01 12:40:06 | 6024632 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`3d991e9767…`](https://stellar.expert/explorer/testnet/tx/3d991e9767dfec7044b645d4b823e24f6a6dbb36d445bb630dcc5dc360702453) |
| 10 | 2026-12-01 12:40:21 | 6024635 | `submit_forecast` | `forecast` | maker técnico (simulación) `GA2WIW…` | sí | [`9b48729a2f…`](https://stellar.expert/explorer/testnet/tx/9b48729a2f478fd2dac5a0b7ce1bf2afce9f1d0d70ff7a60e81a26b4d0f5acae) |
| 11 | 2026-12-01 16:31:56 | 6027414 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`24889100c7…`](https://stellar.expert/explorer/testnet/tx/24889100c75cf9177c98d5c6e53d6b362b825a968fa6514011c472f862c44b6f) |
| 12 | 2026-12-01 17:25:16 | 6028054 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`e874fe833d…`](https://stellar.expert/explorer/testnet/tx/e874fe833d161b2e55d085ceda1e2cad11b570c96e4a698bac407f462e755138) |
| 13 | 2026-12-01 17:25:36 | 6028058 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`ef098a9a29…`](https://stellar.expert/explorer/testnet/tx/ef098a9a2902b008be09d41d557b2672677ef29ad476631af6d1642c629115bc) |
| 14 | 2026-12-01 17:27:51 | 6028085 | `resolve` | `resolved` | resolvedor `GAN5CF…` | sí | [`ac62023067…`](https://stellar.expert/explorer/testnet/tx/ac620230677b49c5f4131daafd90bca38cd4301e67a4d8f5306bb7b7e98eb4bb) |
| 15 | 2026-12-01 17:28:01 | 6028087 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`13b4fe78b5…`](https://stellar.expert/explorer/testnet/tx/13b4fe78b5b1249d862c47b70ca8edd5df23c19a42f62044013d4258af1dd2ad) |
| 16 | 2026-12-01 17:28:11 | 6028089 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`88006f413d…`](https://stellar.expert/explorer/testnet/tx/88006f413de138047faa3d5d9fdf368d79f39bab009ce8ab53ccb2a636e2dc13) |
| 17 | 2026-12-01 17:28:21 | 6028091 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`945d23ed65…`](https://stellar.expert/explorer/testnet/tx/945d23ed65b0a2ac3ba79843a4c91ac4b51f20107d24b7e7e1e3f87d4f76e4ff) |
| 18 | 2026-12-02 17:13:27 | 6045192 | `resolve` | `resolved` | resolvedor `GAN5CF…` | sí | [`945d57939e…`](https://stellar.expert/explorer/testnet/tx/945d57939e2ce35e1b26c3e92fe52ffa071d1dbe9f03831d755452aae8dbe1cd) |
| 19 | 2026-12-02 17:13:32 | 6045193 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`403ee5f61d…`](https://stellar.expert/explorer/testnet/tx/403ee5f61d486023c96f8e3ae0915fc7226186125c4c5d4f4e2fa9a1a11b224f) |
| 20 | 2026-12-02 17:13:42 | 6045195 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`4c5cdf12f7…`](https://stellar.expert/explorer/testnet/tx/4c5cdf12f7fbd062f9453d04a6576c2703778f100e570c9fb8e15af516327b30) |
| 21 | 2026-12-02 17:13:52 | 6045197 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`d292cf0132…`](https://stellar.expert/explorer/testnet/tx/d292cf0132bfa1a8f7d3f7ecdaf4713b145c88acea1298cfdbda5d6226aa8fc7) |
| 22 | 2026-12-02 17:14:02 | 6045199 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`b2fa2dec91…`](https://stellar.expert/explorer/testnet/tx/b2fa2dec910db134a632020bd43c08dd2390d047edc07a1296b42e87525a2934) |
| 23 | 2026-12-02 17:14:07 | 6045200 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`ae0bb73aaa…`](https://stellar.expert/explorer/testnet/tx/ae0bb73aaa554d696a8b0b9f2b604aee5d3f33839fd435243e0f2190d2bfc12c) |
| 24 | 2026-12-02 17:14:17 | 6045202 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`1d775cde17…`](https://stellar.expert/explorer/testnet/tx/1d775cde17217818fc3fe8fb992ccb7b93e55f50ff0b4d9dd197b4d8b1f16ae6) |
| 25 | 2026-12-02 17:14:27 | 6045204 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`c3bbebfe80…`](https://stellar.expert/explorer/testnet/tx/c3bbebfe80a6bfb2d19f41ac9d0624304980dd69b949bd65ae9b0e298769e0fd) |
| 26 | 2026-12-02 17:14:37 | 6045206 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`efd6b7eef0…`](https://stellar.expert/explorer/testnet/tx/efd6b7eef091577e319aa3aa209008be62b150c4f0dbb12ee9841166eef89ba6) |
| 27 | 2026-12-02 17:14:47 | 6045208 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`bc710e4f25…`](https://stellar.expert/explorer/testnet/tx/bc710e4f2548e70c869ab4fa0b4a9161bd85c4eea67e279371c3a8dcac94f549) |
| 28 | 2026-12-02 17:14:57 | 6045210 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`f6ce07fd35…`](https://stellar.expert/explorer/testnet/tx/f6ce07fd351ff9268f33da088b7b1a5694cda5d8999f5e0ea2fb342340884ff2) |
| 29 | 2026-12-02 17:15:07 | 6045212 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`fc93bb6745…`](https://stellar.expert/explorer/testnet/tx/fc93bb67453a2c6c995b064cb328d66c119ece87f1acb07784c5baed1ffb9cb4) |
| 30 | 2026-12-02 17:15:17 | 6045214 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`bce6f6e476…`](https://stellar.expert/explorer/testnet/tx/bce6f6e47622e9b8817cae5a7701e58ac929f6974e114d450c481686bb375f6e) |
| 31 | 2026-12-02 17:15:27 | 6045216 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`28c1c5daba…`](https://stellar.expert/explorer/testnet/tx/28c1c5dabac005880c1a977df2b4a85dd0771c9962023b4a6269b11feb203fd7) |
| 32 | 2026-12-02 17:15:37 | 6045218 | `create_question` | `q_created` | curador `GBM6H4…` | sí | [`e5bcb38364…`](https://stellar.expert/explorer/testnet/tx/e5bcb38364e4d865141335fceb85adc5d4569f2d9c5ce3cfe80a26b910824d10) |
| 33 | 2026-12-03 09:54:32 | 6057205 | `resolve` | `resolved` | resolvedor `GAN5CF…` | sí | [`ef294b7904…`](https://stellar.expert/explorer/testnet/tx/ef294b79045bc68a633d579898ba3f7b57fd4914fff1bfb511a5e2ba0a80c7c9) |
| 34 | 2026-12-03 10:38:02 | 6057727 | `submit_forecast` | `forecast` | agente IA `GCJ3KM…` | sí | [`6aff7a60f4…`](https://stellar.expert/explorer/testnet/tx/6aff7a60f4afad9aa38831477744cd75455b65a91d313639de01a79085a2c4bf) |
| 35 | 2026-12-03 16:53:07 | 6062228 | `resolve` | `resolved` | resolvedor `GAN5CF…` | sí | [`55c0f9c902…`](https://stellar.expert/explorer/testnet/tx/55c0f9c902fbb913cb455705b17ef6e21608efe77219aae945bc2035d6738d6d) |

Tabla generada con los datos de Horizon (`successful`, `source_account`, ledger, hora) y la función invocada decodificada de la operación `invoke_host_function`.

### Ejemplo de evento decodificado (resolución LIVE, tx `55c0f9c9…`, 3 dic 16:53 Lima)

```json
{"topics":["resolved","939bd17a0929cae9351331bac814407b5f1c3bf328a73c4b2b6b551a47f29257"],
 "value":{"evidence_hash":"116b393800578d04f4509fd5aabc6746bbcb4f437cadd43a34cfe693e8ca1a55","outcome":1,"resolved_at":"1796334787"}}
```

---

## 4. Cruce base de datos ↔ API ↔ cadena

Consultas a `https://praev.vercel.app/api/v1/*` comparadas con los eventos on-chain:

| Contraste | API / BD | Cadena | Coincide |
|---|---|---|---|
| Preguntas | 26 (`/api/v1/questions`) | 26 eventos `q_created` | Sí |
| Tesis selladas | 4 (suma de `sealedCount`) | 4 eventos `forecast` | Sí |
| Preguntas resueltas | 5 (3 DEMO + 2 LIVE) | 5 eventos `resolved` | Sí |

**Tres casos cruzados** (`/api/v1/proof/<id>` ↔ eventos, tx y estado):

1. **DEMO resuelta** `ebbc4982-f6a8-4d82-9caf-97a41ef44fae` (chain id `694b57ec5d43…`):
   - `SHA-256(specBytes)` = `specHash` = `spec_hash` del evento `q_created` (tx `98939d72…`, ledger 6 024 316).
   - Tesis 1: `GA2WIW…`, tx `0bdca58e…`, ledger 6 024 318; commitment `6e9564e7e40497d573d811dbbe2f40ae8873d26fccf923373dee5b9c8589374a` coincide con el evento (forecaster, ledger y commitment).
   - Tesis 2 (agente): `GCJ3KM…`, tx `afd121cb…`, commitment `d2882b67bc0ad76e4cd17e9862a58e1c9bb44cc218a95d1c248318d868cc37a1` coincide.
   - Resolución YES: tx `4f15be46…` (ledger 6 024 526, 2026-12-01 12:31:16 Lima); `SHA-256(manifest)` = `6f2e314347540f7f…` = `evidence_hash` del evento `resolved`.
2. **LIVE resuelta con datos reales (SENAMHI)** `f5e1622e-54fa-4594-be03-528f5d5987b1` (chain id `14c9dd5753df…`): creada tx `e874fe83…`, resuelta tx `ef294b79045bc68a633d579898ba3f7b57fd4914fff1bfb511a5e2ba0a80c7c9` (YES); `SHA-256(manifest)` = `958413f9305dd3b5…` = `evidence_hash` on-chain; `spec` coincide. Sin tesis selladas (no puntúa a nadie).
3. **LIVE abierta con tesis del agente** `49184a6c-6331-46f7-8167-ba4f367fe6ad`: creada tx `945d23ed…` (ledger 6 028 091); tesis `GCJ3KM…` tx `6aff7a60f4afad9aa38831477744cd75455b65a91d313639de01a79085a2c4bf` (ledger 6 057 727), commitment `337ee7d4bf193ce9a1bc753f8562072fda076f8c9f9c5fb527ba600628dfd964` coincide con el evento; la API no devuelve la probabilidad antes del cierre (`revealed: false`).

**No verifiqué yo:** que el contenido de cada tesis revelada reproduce su compromiso (eso lo hace el verificador de la app, `lib/verify.ts`); sí comprobé el compromiso, la spec y el manifest.

---

## 5. Cómo verifica un jurado (comandos reproducibles)

Los comandos con ✔ los **ejecuté** hoy; los marcados ◻ son los equivalentes con `stellar` CLI que **no ejecuté** (la caja no tiene stellar-cli).

```bash
CID=CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X

# ✔ 1. El RPC público de testnet está sano
curl -s -X POST https://soroban-testnet.stellar.org -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'

# ✔ 2. Los 35 eventos del contrato (independiente de la retención del RPC), con ledger, tx y datos
curl -s "https://api.stellar.expert/explorer/testnet/contract/$CID/events?limit=200" | jq '._embedded.records | length'

# ✔ 3. Una transacción: exitosa, quién firmó, cuándo (la resolución DEMO)
curl -s https://horizon-testnet.stellar.org/transactions/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2 \
  | jq '{successful, ledger, created_at, source_account}'

# ✔ 4. La prueba pública de praev y su cruce con la cadena
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq '.receipts.resolution, .specHash'
# SHA-256 del manifest = evidence_hash anclado (debe dar 6f2e314347540f7f…)
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq -r .manifestBytesB64 | base64 -d | shasum -a 256

# ✔ 5. Verificador sin confiar en praev (recalcula en tu navegador contra el contrato)
#    https://praev.vercel.app/verify/ebbc4982-f6a8-4d82-9caf-97a41ef44fae

# ✔ 6. Eventos desde el RPC (el RPC escanea ~10 000 ledgers por llamada: usa el cursor; solo retiene ~7 días)
curl -s -X POST https://soroban-testnet.stellar.org -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"getEvents","params":{"startLedger":5969473,"filters":[{"type":"contract","contractIds":["'$CID'"]}],"pagination":{"limit":200}}}' | jq '.result.events|length, .result.cursor'

# ◻ 7. Con stellar CLI (leer el estado del contrato por simulación; cualquier cuenta de testnet sirve)
stellar contract invoke --id $CID --network testnet --source-account <TU_CUENTA_TESTNET> -- schema_version
stellar contract invoke --id $CID --network testnet --source-account <TU_CUENTA_TESTNET> -- curator

# ◻ 8. Descargar la Wasm y comparar el hash con deployment.json
stellar contract fetch --id $CID --network testnet --out-file praev.wasm && shasum -a 256 praev.wasm
# esperado: 6d63f17913cdba2677cc2fc508b5563a2f32f96296ab111f80e713fd6020bab0

# ✔ 9. Pruebas del contrato en un clon limpio (Rust ≥ 1.91; en la caja con rustc 1.100.1)
git clone https://github.com/devmondoss/praev && cd praev/contracts && cargo test --locked   # 26 passed
```

---

## 6. Qué falta, ordenado por impacto antes de las 23:59

| # | Qué falta | Impacto | Arreglo mínimo | Esfuerzo |
|---|---|---|---|---|
| 1 | **Firma real con extensión de wallet nunca probada** (T25 NOT RUN) | Muy alto (Funcionalidad 25 % + credibilidad de todo el flujo) | Wallet en Testnet fondeada (Friendbot) → firmar una tesis en una pregunta LIVE abierta → guardar el hash de la tx y capturar el recibo; si falla, copiar el error exacto | 20–30 min |
| 2 | **Evidencia on-chain no está dentro del repo** y el RPC público olvidará el ledger de despliegue ~sáb 5 dic 08:00 Lima | Alto (el jurado evalúa 5–7 dic) | Copiar este informe (`evidencias-stellar.md`) y `verify/chain-out.json` a `docs/evidencias/` del repo y enlazar la sección de `readme-seccion-stellar.md` en el README; commit y push | 10 min |
| 3 | **Solo 2 direcciones y 4 tesis; sin personas reales** | Alto (Problema e impacto, perfil vacío) | 1–3 tesis reales de otras personas en preguntas LIVE abiertas (cierran 5–16 dic); declarar el número real | 30–60 min |
| 4 | **4 preguntas LIVE vencidas sin resolver; resolución manual; último intento falló** | Medio-alto | Revisar red y correr `npm run ops:daily` (pide confirmación) antes de grabar; dejar el Mac encendido hasta el 7 dic si quieres seguir resolviendo | 10–15 min |
| 5 | **No declaras en el README qué usa de Stellar y qué no** (sin activos/USDC/pagos; reputación off-chain; resolvedor centralizado) | Medio (honestidad ante el jurado; "Uso de Stellar" 25 %) | Pegar la sección `readme-seccion-stellar.md` | 5 min |
| 6 | **No se pudo reproducir el hash de la Wasm desde el código** | Medio-bajo | En tu Mac (con stellar-cli): `git checkout 9f4b382 && cd contracts && stellar contract build && shasum -a 256 target/wasm32v1-none/release/praev_registry.wasm` y comparar con `6d63f179…bab0`; anotar el resultado (coincide / no coincide y por qué) | 10 min |
| 7 | **TTL de entradas por pregunta no se renueva con el script** | Bajo hoy (la más antigua ~23,6 días; el jurado evalúa 5–7 dic) | Opcional: `npm run contract:extend` antes de entregar (instancia + Wasm) | 5 min |
| 8 | **Contrato "unverified" en Stellar Expert** | Bajo | Opcional (no hacer hoy si no hay tiempo): verificación de código fuente con el flujo de atestación del explorador | 30+ min, incierto |

**No recomiendo hoy:** añadir pagos/USDC o un contrato nuevo (riesgo alto, poco tiempo); mejor declarar el alcance con franqueza.

---

## 7. Límites de esta auditoría

- Todo lo on-chain proviene de consultas de lectura realizadas el 4 dic 2026 entre ~17:55 y ~18:05 Lima. Los totales cambiarán si se escribe de nuevo en el contrato.
- No ejecuté la UI con wallet ni hice transacciones. No ejecuté `stellar` CLI.
- La compilación reproducible de la Wasm no se pudo comprobar en la caja (requiere `stellar contract build`); la comprobación hecha es: código on-chain = `wasmHash` de `deployment.json`.
- `cargo test` se ejecutó sobre una copia de `git ls-files` (HEAD `2eb1561`). El código del contrato (`contracts/praev-registry/src`, `Cargo.toml`, `Cargo.lock`) no cambia desde el commit `9f4b382` (28 nov 08:02 Lima, `git log` en el Mac), que es el mismo `commit` que declara `deployment.json`; el despliegue fue 08:03 Lima.
- Las rutas y líneas son de la copia en `/workspace/praev-review/repo` (HEAD local `2eb1561` + `bases.md`, copiada a las ~17:45 Lima). **Aviso:** a las ~18:10 Lima el árbol de trabajo del Mac mostraba 14 archivos de `src/` y docs con cambios sin commitear (UI y ADR); no los hice yo (mi acceso fue solo lectura) y no afectan a la integración con Stellar, pero no están en mi copia.

---

## 8. Addendum — pagos en testnet (4 dic 2026, después de esta auditoría)

La sección 6 desaconsejaba añadir pagos el mismo día. Se añadieron igual, con alcance cerrado en [ADR-043](10-decisions/ADR-043-pagos.md): precio fijo, sin custodia, sin pozo y sin depender del resultado. Patrocinio (10 XLM o 1 USDC) y propina (1 XLM o 1 USDC). USDC es el de Circle en testnet, emisor `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`.

Estas transacciones **no** usan las cuentas del operador ni escriben en su base. Son dos cuentas nuevas, fondeadas con Friendbot. El faucet público de Circle respondió 404 (la página exige captcha), así que el script compró 2 USDC en el DEX y después hizo un `payment` clásico de 1 USDC. El memo es `SHA-256` del preimage `praev.pay.v1`. El uuid del memo de XLM **no** es una pregunta de la API: es un identificador de esta prueba.

| Qué | Hash | Enlace |
|---|---|---|
| Pago 10 XLM (patrocinio) | `ce299fe3c6cd44a51cd0137c625e542b812491ae41aa84c629f348176fc0c189` | https://stellar.expert/explorer/testnet/tx/ce299fe3c6cd44a51cd0137c625e542b812491ae41aa84c629f348176fc0c189 |
| Trustline USDC del pagador | `c3354c201a1e57c1ccc3245e09808c9f5c3bfad084164783b63f00dbd79c88ab` | https://stellar.expert/explorer/testnet/tx/c3354c201a1e57c1ccc3245e09808c9f5c3bfad084164783b63f00dbd79c88ab |
| Trustline USDC del destino | `2fd5203803fb9694ca4db65bdf203e849da72974d2096c3428a82381b64d6ea6` | https://stellar.expert/explorer/testnet/tx/2fd5203803fb9694ca4db65bdf203e849da72974d2096c3428a82381b64d6ea6 |
| Compra de 2 USDC en el DEX (solo fondeo) | `6d3ce9e7549440a57fdd6c1e30c24a515ff91d4a81a1f4d988011a08bc87f590` | https://stellar.expert/explorer/testnet/tx/6d3ce9e7549440a57fdd6c1e30c24a515ff91d4a81a1f4d988011a08bc87f590 |
| Pago 1 USDC Circle (propina) | `e65dacc4aa932965dd4a33ca5cb1c253937d16ab76703624b5f4c694f1abc260` | https://stellar.expert/explorer/testnet/tx/e65dacc4aa932965dd4a33ca5cb1c253937d16ab76703624b5f4c694f1abc260 |

Cuentas de la prueba: pagador `GBWGD22GTJU2LZAETJXDQ4O7TU6ULCQZU3RJTWOOSI2DV4HHUOTA6CSP`, destino `GCHLVXUCQHQ5BYFC3LNN2AO2HDGDZMBDPAEUKMKIWI5WWLFJ64PZPFKS`. Horizon confirmó el 10 XLM nativo y el 1 USDC con el emisor de Circle. Ledgers 6080645 (XLM) y 6080649 (USDC).

Repetir la prueba, con cuentas nuevas: `npm run payment:e2e`.

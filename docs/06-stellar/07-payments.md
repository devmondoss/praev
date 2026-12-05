# praev Pay, pagos no custodiales

**Estado:** riel en testnet (ADR-043); el reparto por reputación previa sigue pendiente · **Versión:** 1.3 · **Fecha:** 2026-12-04

Visión: pago fijo por patrocinar una pregunta o por agradecer a un maker, sin depender del resultado. La wallet del pagador firma una transferencia al destinatario; praev no mantiene saldo, claves ni permiso unilateral. El reparto previsto en ADR-030 (un precio fijo que se reparte según la reputación que los makers **ya tenían**, nunca según si aciertan esa pregunta) no está en esta entrega: el riel de abajo es el que lo permitirá, sin custodia y sin pozo.

No es una apuesta, ni un pozo de premios, ni un checkout. Los activos de testnet no tienen valor real.

## Qué hay

| | |
|---|---|
| Patrocinio `sponsor` | Precio fijo a `PRAEV_TREASURY_ADDRESS` por una pregunta pública o una propuesta abierta. La misma cuenta no lo paga dos veces. |
| Propina `tip` | Precio fijo, directo al maker que ya tiene una tesis sellada. Otra propina es otra transacción; la misma tx no se acredita dos veces. |
| XLM | Activo nativo. Patrocinio `10.0000000`, propina `1.0000000`. |
| USDC | Solo el de Circle en testnet, emisor `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` ([Circle](https://developers.circle.com/stablecoins/usdc-contract-addresses), verificado el 4 dic 2026). Patrocinio y propina: `1.0000000`. El emisor de mainnet (`GA5ZSE…`) se rechaza. |
| Fuera | Reparto, escrow, path payment, SEP-24/SEP-6, SAC como camino de pago, monto elegido por el cliente, mainnet. |

La trustline de USDC es obligatoria en la cuenta que paga y en la que recibe. Si falta, la API responde `400 TRUSTLINE_REQUIRED` y dice cuál cuenta y cuál emisor. Sin eso Stellar rechaza el pago con `op_no_trust`.

## Cómo se ata a praev

El memo de la transacción es un hash (32 bytes), no un texto. Es `SHA-256` UTF-8 de estas líneas, sin línea vacía al final:

```text
praev.pay.v1
purpose:sponsor
asset:XLM
issuer:-
amount:10.0000000
payer:G…
destination:G…
reference:question:<uuid>
question:<uuid>
```

`issuer` es `-` en XLM y el emisor de Circle en USDC. `question` es `-` si la propina no cita una pregunta. La referencia es `question:<uuid>`, `proposal:<uuid>` o `maker:<G…>`.

La base guarda ese texto y exige `memo_hash = SHA-256(texto)`. Al confirmar, Horizon tiene que devolver el mismo hash, el mismo monto, el mismo activo, el mismo destino y la misma cuenta de origen. Si no coincide, no se acredita.

## API

Mismo cuidado que las tesis: el servidor arma la tx, el usuario la firma, y solo se envía si el hash del sobre (sin firmas) es el que se guardó. No hay fee-bump. Repetir el mismo sobre devuelve el recibo. Preparar la misma petición otra vez, mientras no venza (10 minutos), devuelve la misma tx.

| Método | Ruta | Respuesta |
|---|---|---|
| POST | `/api/v1/payments/prepare` | `intentId`, `unsignedXdr`, `txHash`, `expiresAt`, `networkPassphrase`, `payment` (con el preimage del memo) |
| POST | `/api/v1/payments/submit` | `{ intentId, signedXdr }` → 200 confirmada o fallida, 202 si aún no hay ledger |
| GET | `/api/v1/payments/{hash}` | el recibo; si sigue enviada, relee Horizon y no reenvía |

Prepare de patrocinio:

```json
{"purpose":"sponsor","asset":"XLM","payer":"G…","reference":{"type":"question","id":"<uuid>"}}
```

Prepare de propina:

```json
{"purpose":"tip","asset":"USDC","payer":"G…","maker":"G…","questionId":"<uuid opcional>"}
```

No se envía `amount` ni `destination`. Un cuerpo con campos de más es `400`.

Errores nuevos: `TRUSTLINE_REQUIRED` (400), `ALREADY_PAID` (409), `PAYMENT_NOT_FOUND` (404), `HORIZON_UNAVAILABLE` (503, reintentable). El resto reutiliza los de las tesis (`INTENT_MISMATCH`, `INTENT_EXPIRED`, `INVALID_XDR`, `INTEGRITY_ERROR`).

## Qué comprobar en la red

`npm run payment:e2e` crea dos cuentas, las fondea con Friendbot, paga 10 XLM y 1 USDC de Circle y relee Horizon. No imprime semillas ni usa las llaves del operador. El 4 dic 2026 el faucet público de Circle (`POST /api/faucet`) respondió 404: la página exige captcha y no hay API abierta. El script, en ese caso, compra 2 USDC en el DEX de testnet (path payment) solo para tener saldo, y el pago que se verifica sigue siendo un `payment` clásico de 1 USDC.

La fila de la base solo existe cuando alguien llama a la API contra Postgres. El script de evidencia no escribe en la base del operador.

## Interfaz (4 dic, ADR-047)

- **Patrocinio:** sección «Respaldar la pregunta» en la pestaña Decisión de `/q/[id]`. **Propina:** desplegable «Agradecer a esta persona» en cada pronóstico humano ya revelado (nunca antes del revelado ni a la IA).
- Componente `src/components/payments/pay-button.tsx`; textos y precios en `src/lib/pay-copy.ts` (los montos salen de `PAYMENT_PRICES`; la interfaz solo elige el activo).
- Flujo: `prepare` → firma en la wallet → `submit` → sondeo de `GET /api/v1/payments/{hash}` hasta `confirmed` o `failed` (~45 s). No hay confirmación simulada.
- Sin `PRAEV_TREASURY_ADDRESS`, el patrocinio responde 503 `PAYMENTS_UNAVAILABLE`; la propina no depende de la tesorería.
- Redacción: ningún texto habla de ganar, premios, cuotas ni rendimientos; siempre «monto fijo» y «no depende de si acertó».
- **Pendiente de verificar a mano:** el ciclo con una wallet real en un teléfono (la interfaz se comprobó en navegador hasta el botón «Conectar wallet», no la firma).

## Faucet de testnet (4 dic, ADR-050)

Para probar sin Friendbot, `POST /api/v1/faucet` con `{ "address": "G…" }` envía 20 XLM de prueba desde la cuenta dedicada de `PRAEV_FAUCET_SECRET`. Respuestas: `{ state: "sent", amount, txHash, explorer }` si crea o completa la cuenta; `{ state: "enough" }` si ya tiene 20 XLM o más; `FAUCET_UNAVAILABLE` (503) si está apagado o sin fondos. El cliente (`requestTestFunds` en `src/lib/funding.ts`) lo prueba primero y cae a Friendbot. El envío es un `createAccount` o un pago nativo firmado en el servidor y enviado a Horizon; no se guarda nada en la base. Las pruebas están en `tests/unit/faucet.test.ts`.

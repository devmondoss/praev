# API REST y contratos de transporte

**Estado:** P0 especificación · **Versión:** 1.6 · **Fecha:** 2026-12-01

Base `/api/v1`, JSON UTF-8; timestamps Unix segundos; bps integer; IDs UUID; hashes lowercase hex. Lecturas públicas, sin credenciales. Escrituras de usuario son preparación y envío de tx, no autoridad de negocio. Admin por CLI local, no ruta pública de resolución.

| Método y ruta | Input | Respuesta |
|---|---|---|
| GET `/questions?mode=LIVE&status=OPEN&limit=20` | filtros allowlist, limit 1..50 | `{items,nextCursor}` |
| GET `/questions/{id}` | UUID | `{spec,proof,status,sealedCount,consensus,humanConsensus,anchor,brief,resolution}`; `consensus` es `null` antes del cierre |
| GET `/questions/{id}/forecasts?limit=50` | cursor opcional | `{items,nextCursor}`; antes del cierre cada item trae solo address, seq, commitment, hora y tx; después, la tesis y su estado `revealed/unrevealed/invalid` |
| GET `/questions/{id}/evidence` | purpose opcional | `{items}` metadata |
| GET `/evidence/{id}/content` | UUID | bytes exactos si publicables, MIME seguro |
| GET `/makers?mode=LIVE&category=economy_finance` | filtros | `{items:[{address,kind,n,brier,provisional}]}` |
| GET `/makers/{address}?category=` | dirección G; categoría opcional | perfil con las métricas de [10-reputation](../04-domain/10-reputation.md) por cohorte (incluye `versusConsensus`, `versusAi`, `calibration` desde n ≥ 20 y `pnl: null`) e historial paginado con enlaces a tx |
| GET `/proof/{id}` | UUID pregunta | spec bytes b64, chain ID, contract, hashes, status, receipts y manifest si existe |
| POST `/forecasts/prepare` | `ThesisPayload` completo (con sal del cliente) | intentId, commitment, expected, unsignedXdr, expiresAt |
| POST `/forecasts/reveal` | `ThesisPayload` del recibo | 200 si el hash coincide con el compromiso on-chain y la pregunta ya cerró; 409 si no |
| POST `/proposals` | propuesta canónica + firma `signMessage` de la wallet | 201 `{id,status}`; sin montos ni PII |
| POST `/transactions/submit` | intentId, signedXdr | 202 `{txHash,state}` o receipt idempotente |
| GET `/transactions/{hash}` | hash exacto | `{state,txHash,ledger,reason}` |
| POST `/payments/prepare` | `purpose` sponsor o tip, `asset` XLM o USDC, `payer`; sponsor lleva `reference`, tip lleva `maker` | `intentId`, `unsignedXdr`, `txHash`, precio fijo, memo |
| POST `/payments/submit` | intentId, signedXdr | 200 confirmada o fallida; 202 si aún no hay ledger. El mismo sobre no acredita dos veces |
| GET `/payments/{hash}` | hash exacto | recibo; si sigue enviada, relee Horizon |
| GET `/health` | ninguno | `{app:'ok',db:'ok|error',rpc:'ok|error'}`; no secretos |

Ejemplo prepare:
```json
{"schema":"praev.thesis.v1","questionId":"6acaa9ba-0d32-4bb8-936c-48d96e82fb0d","forecaster":"<dirección G válida de testnet>","seq":1,"kind":"human","probabilityBps":7000,"anchorBps":4200,"factors":[{"label":"Presión compradora de fin de mes","direction":"up"}],"evidence":[],"changeMyMind":"Una baja del dólar global mayor a 1 % antes del cierre","note":"","informationCutoff":1795000000,"agent":null,"salt":"<64 hex del CSPRNG del navegador>"}
```
La dirección ejemplo es placeholder, no ejecutable. Server valida question OPEN, address, rango de p, longitudes, sal y IDs; comprueba que `seq` es el siguiente leído de la cadena; canonicaliza, calcula el compromiso y guarda el payload en `thesis_payloads` (no visible hasta el cierre), guarda intent con expected args, simula. No firma ni cobra. `submit` parsea XDR con testnet passphrase, rechaza operación extra/fee bump no soportado, compara hash de envelope sin firmas (transaction hash), source, contract y args con intent, valida expiración, envía a RPC. La firma y require_auth se validan en red; no crear sesión de login a partir de mera conexión wallet. Enviar XDR firmada repetida devuelve estado existente si coincide; jamás crear otra versión automática.

No endpoint para actualizar forecast existente. `GET proof` incluye bytes de spec base64 y hashes; historial de forecast paginado, evidencia descarga bajo content. Metadata pública puede ser cacheada brevemente, estados y prepare no-cache. Limitaciones: indexación eventualmente consistente, 202 no es SUCCESS, cursor opaco y estable. Documentar OpenAPI futuro; contrato de MVP en este archivo.

## Implementación de lectura (1 dic, HU-20)

Implementados: `GET /questions`, `/questions/{id}`, `/questions/{id}/forecasts`, `/proof/{id}`, `/questions/{id}/evidence`, `/evidence/{id}/content`, `/makers`, `/makers/{address}` y `/health`; el resto de la tabla sigue pendiente (Sprint 2). Código en `src/server/api/` y `src/app/api/v1/`.

- **Filtros** `mode`, `status`, `category` con allowlist (y `address` en `/forecasts` para conocer la siguiente versión de un maker); `limit` 1–50 (20 por defecto); cursor opaco (base64url) con paginación por clave `(closes_at, id)` o `(address, seq)`. Un valor fuera de la lista o un cursor roto es `400 INVALID_INPUT`.
- **Errores** con el envelope `{error:{code,message,requestId,retryable}}`, `x-request-id` y sin stack ni SQL; una caída de la base es `503 DB_UNAVAILABLE` con `retryable: true`. Un borrador se ve como una pregunta que no existe (404).
- **Nada se revela antes del cierre.** `/forecasts` devuelve address, seq, compromiso, hora y tx; solo cuando el último ledger indexado alcanza `closes_at` agrega la tesis y su estado (`revealed` / `unrevealed`). `/questions/{id}` trae `consensus` y `humanConsensus` en `null` hasta entonces; después son la mediana de la última versión de cada maker (todas / solo humanos). Un test busca `probabilityBps`, `thesis`, `changeMyMind` y `salt` en todas las respuestas previas al cierre.
- **Conteo.** `sealedCount` es `null` mientras el indexador no haya corrido, nunca un 0 no verificado.
- **`/proof/{id}`** devuelve los bytes de la spec (base64), sus hashes, los recibos (creación, tesis, resolución) y el manifest de resolución con sus bytes: cualquiera comprueba `SHA-256(manifest) = evidence_hash` anclado en la cadena sin confiar en praev (verificado con el ciclo DEMO).
- **Caché:** lista, detalle y prueba `public, s-maxage=10`; `/forecasts` y errores `no-store`.

## Implementación de la firma humana (1 dic, HU-31 parcial)

Implementados: `POST /forecasts/prepare`, `POST /transactions/submit`, `GET /transactions/{hash}` y `POST /forecasts/reveal` (`src/server/forecasts/prepare.ts`, `src/server/stellar/prepare-chain.ts`, `src/app/api/v1/`). Cuerpo máximo 16 KB (413).

- **prepare** valida la tesis (solo `kind: human`; la IA la sella el operador), que la pregunta esté OPEN con al menos 30 s de margen, que la dirección no sea el curador ni el resolvedor y que `seq` sea el siguiente de la cadena (si no, 409 `SEQ_CONFLICT`: nunca cambia la versión sola). Guarda los bytes (`thesis_payloads`, `source='prepare'`), simula `submit_forecast` con los bindings (los errores del contrato se traducen: `Closed`→`QUESTION_CLOSED`, `Terminal`→`TERMINAL`, `RoleConflict`→`ROLE_CONFLICT`) y devuelve la tx **sin firmar** más un intent con el hash esperado; el intent vence al cierre o al vencer la tx.
- **submit** acepta solo el XDR cuya tx, sin firmas, tiene el hash del intent (así cualquier cambio de fuente, contrato, argumentos o fee se rechaza como `INTENT_MISMATCH`), con al menos una firma y sin fee-bump. Repetir el mismo envelope es idempotente. `200` si ya hay SUCCESS, `202` `submitted` si aún no (no es éxito) y se consulta `GET /transactions/{hash}`; `NOT_FOUND` de la red se informa como pendiente, no como fallo.
- Al confirmar se reconcilia de inmediato (proyecta el evento a `forecasts`).
- **reveal** (recibo): 200 solo si los bytes abren un compromiso sellado en la cadena y la pregunta ya cerró; si no, 409 `COMMITMENT_MISMATCH` / `QUESTION_NOT_CLOSED`. Una tesis preparada y nunca firmada no se revela ni entra al consenso: la revelación exige el compromiso en `forecasts`.
- **Verificado en testnet:** `npm run wallet:sim -- <pregunta> <identidad>` hace prepare → firma con el keystore (como una wallet) → submit → estado → reconcilia, y confirmó una tesis real (`9b48729a…`).

## Propuestas del taker (1 dic, HU-50)

`POST /proposals` con `{ proposal, signature }` (`src/server/proposals/`, `src/domain/questions/proposal.ts`): la propuesta `praev.proposal.v1` se valida (categoría y subcategoría con fuente habilitada, país ISO, sin correos, números largos ni montos; el umbral de referencia va como porcentaje), la **firma de mensaje SEP-53** (`SHA-256("Stellar Signed Message:\n" + texto canónico)`, base64 o hex) debe ser de la cuenta `requester`, la hora de la propuesta debe estar a ±10 min del servidor (anti-repetición) y cada cuenta puede tener 3 propuestas sin revisar (`RATE_LIMITED`). 201 con `{ id, status: "submitted" }`; reenviar lo mismo es idempotente (200). No da permisos: el curador revisa por CLI (`npm run proposal:review`) y publica con las plantillas. Pendiente de verificar con una wallet real: el formato exacto de la firma que devuelve cada wallet.

**Evidencia (1 dic, HU-21):** `GET /questions/{id}/evidence?purpose=forecast|resolution` lista los metadatos (fuente, hora de descarga, MIME, SHA-256, tamaño y `contentUrl`); `GET /evidence/{id}/content` devuelve los **bytes exactos** como descarga (`application/octet-stream`, `attachment`, `nosniff`) con el hash en `x-content-sha256`, solo de preguntas públicas.

## API interna de operación local (3 dic, ADR-041)

No forma parte de `/api/v1` ni es pública. `/api/internal/ops` solo responde en el servidor local con `PRAEV_LOCAL_OPS=1` (si no, 404 sin cuerpo; ver [seguridad](../08-quality/01-security.md)).

| Método | Cuerpo | Respuesta |
|---|---|---|
| GET | — | `{enabled,intervalHours,running,lastRun,lastDryRun,nextRunAt,now,intervals}` |
| POST | `{"action":"enable"\|"disable"\|"run"\|"dry-run"}` o `{"action":"set-interval","intervalHours":1\|3\|6\|12\|24}` | el mismo estado; `run` y `dry-run` devuelven 202 y la ejecución sigue en segundo plano; 409 `BUSY` si ya hay una; 400 `INVALID_INPUT` si la acción no es válida |

Las acciones exigen el encabezado `x-praev-ops: 1` y `Origin` igual al host.

## Pagos no custodiales (4 dic, ADR-043)

`POST /payments/prepare`, `POST /payments/submit` y `GET /payments/{hash}` (`src/server/payments/`, `src/app/api/v1/payments/`). El detalle del precio, del memo y de los activos está en [07-payments](../06-stellar/07-payments.md).

- **prepare** no acepta monto ni destino. El patrocinio va a `PRAEV_TREASURY_ADDRESS`; la propina, al maker con tesis sellada. USDC exige la trustline de Circle en testnet en las dos cuentas (`TRUSTLINE_REQUIRED` si falta). Como en las tesis, simula el sobre en testnet (aquí Horizon, no el RPC del contrato), guarda el intent con el hash y devuelve la tx sin firmar. Repetir la misma petición antes de que venza devuelve la misma tx.
- **submit** exige el hash del sobre sin firmas, al menos una firma y ninguna fee-bump. Solo marca `confirmed` si Horizon devuelve ese pago (monto, activo, destino, origen y memo). `202` no es éxito.
- **GET** no reenvía. Una tx desconocida es `404 PAYMENT_NOT_FOUND`. Un patrocinio ya cobrado a la misma cuenta y referencia es `409 ALREADY_PAID`.

# Matriz de pruebas reproducibles

**Estado:** P0; en curso · **Versión:** 1.5 · **Fecha:** 2026-12-02

**Pasan al 28 nov:** T01–T04, T05 (parte Rust), T06–T11 con `npm run contract:test` (26 tests, incluido el decode del XDR de los cinco eventos); T12, T13 y T29 con `npm test`. La parte de repositorio de T30 (ninguna fila de `thesis_payloads` antes del cierre) pasa en `tests/unit/db.test.ts` contra PGlite; la parte de API llega con HU-20. El resto sigue pendiente. T11 «sin score» se cumple on-chain porque el contrato no calcula score; la exclusión del ranking se prueba en TS con T15.

| ID | Nivel | Caso | Esperado |
|---|---|---|---|
| T01 | Rust | crear válido | state y evento |
| T02 | Rust | creator no autorizado | host rechaza |
| T03 | Rust | ID duplicado | Exists |
| T04 | Rust | roles iguales / tiempos inválidos | RoleConflict / InvalidTime |
| T05 | Rust + API | compromiso cero (Rust); p=0, 10000 y 10001 en `prepare` | InvalidHash; dos válidos, último rechazado |
| T06 | Rust | forecast exactamente cutoff | Closed |
| T07 | Rust | seq repetida/salto, address ajena | rechazo |
| T08 | Rust | resolver/curator forecast | rechazo |
| T09 | Rust | resolve temprano / tarde / sin auth | rechazo |
| T10 | Rust | resolve YES/NO, doble | terminal, doble falla |
| T11 | Rust | invalid y cancel válidos | sin score |
| T12 | TS | canonicalización key order/NFC/float | igual/igual/rechazo |
| T13 | TS | alterar byte | mismatch |
| T14 | TS | mediana n=0,1,2,3 y versiones | null y valores exactos |
| T15 | TS | Brier extremos, demo/live | correcto, separado |
| T16 | TS | threshold L=0, C>L, igualdad | N/D, no cruce, indiferencia |
| T17 | TS | parser faltante/duplicado/igualdad | invalidar, no doble suma, NO |
| T18 | TS | IA IDs inventados/refusal/late source | no firma |
| T19 | DB | evento duplicado, conflicto distinto | idempotente, alerta |
| T20 | API | signed XDR alterado/otra red/operación extra | rechazo |
| T21 | API | timeout RPC, retry submit | unknown, no duplicación |
| T22 | browser | lectura sin wallet y mobile | usable |
| T23 | browser | rechazo firma | draft persiste |
| T24 | browser | snapshot cambia p, recarga, export/delete | registro intacto |
| T25 | testnet manual | ciclo real con dos direcciones | hashes, receipts, score |
| T26 | testnet | verifier con contrato diferente / historia vieja | mismatch/unavailable |
| T27 | source | acceso LIVE y muestra | GO o bloqueo explícito |
| T28 | CI | clon limpio, lint/types/tests/build | todo verde |
| T29 | TS | compromiso de tesis: misma tesis con otra sal, sal inválida, byte alterado | distinto, rechazo, mismatch |
| T30 | API | lectura de tesis antes del cierre (lista, detalle, proof, makers) | nunca devuelve probabilidad ni fundamentos |
| T31 | TS | revelado: última versión `unrevealed` con versión anterior revelada | el maker queda fuera, no se usa la anterior |
| T32 | API | `reveal` con recibo correcto, alterado y antes del cierre | 200, 409, 409 |
| T33 | TS | ancla `fx_daily` y `precipitation` con fixtures; menos de 30 ventanas | valor exacto; control 5000 etiquetado |
| T34 | TS | métricas del perfil: acierto con p=5000, BSS con ancla 0, P&L de decisión YES/NO, consenso leave-one-out | valores exactos del ejemplo de 10-reputation |
| T35 | TS | parser `single`: dato `n.d.`, dos valores el mismo día, igualdad con el umbral | faltante, invalidar, NO |
| T36 | API | propuesta con firma inválida, de otra dirección o con montos | rechazo |

Tests Rust usan `Env` y testutils, ledger timestamps controlados solo en unitarias. Verificar auth negativa sin `mock_all_auths` indiscriminado. Vitest dominio puro, integración con DB aislada, Playwright UI con adapter fake marcado solo en test; no usar mock para evidencia final. T25 es manual con wallet real testnet. Registrar comando, fecha, versión, commit y resultado. No escribir PASS antes de ejecutar.

## Cobertura añadida el 1 dic

`tests/unit/indexer.test.ts` (proyección idempotente, huérfanos, conflictos sin avanzar cursor, cursor paginado, hueco de retención, reloj de revelado), `oracle.test.ts` (regla T17/T35, parsers con las muestras reales de BCRP y SENAMHI, manifest), `resolve.test.ts` (espera vs invalidación, firma solo con relectura de la cadena, lote), `anchor.test.ts` (anchor.v1) y `api.test.ts` (filtros, cursor, envelope de error y que ninguna respuesta filtre una probabilidad antes del cierre). Contra testnet real: ciclo DEMO completo y `chain:reconcile -- --full` idempotente.

## Registro de ejecución (2 dic 2026, HU-40)

Comandos corridos en este equipo, sobre el commit `528292f` salvo donde se indica. **PASS** solo donde el comando se ejecutó y terminó en verde; lo demás figura como **NOT RUN**.

| Comando | Resultado |
|---|---|
| `cargo test --manifest-path contracts/Cargo.toml` | 26 passed, 0 failed |
| `npx vitest run` | 40 archivos, **400 passed** |
| `npm run lint` y `npm run typecheck` | sin errores |
| **T28, clon limpio** (`git clone` del commit `1eac869` → `npm ci` → lint → typecheck → vitest → `npm run build`) | todo con código de salida 0; 369 tests |
| `npm run ops:daily -- --yes --days 10` contra testnet y la base real | 1 resolución DEMO confirmada y 14 preguntas LIVE publicadas con ancla; reconciliación con 0 conflictos |
| `npm run contract:extend` | instancia y Wasm renovados (~31 días) |
| `/`, `/makers`, `/proponer`, `/methodology`, `/api/v1/health` en producción tras el despliegue | 200; health con `db: ok`, `rpc: ok`, red testnet |

| ID | Estado | Dónde se comprueba |
|---|---|---|
| T01–T11 | PASS | Rust, 26 tests (`contracts/`) |
| T12, T13 | PASS | `hash.test.ts` |
| T14 | PASS | `api.test.ts` (consenso: impar, par, vacía, última versión) |
| T15, T34 | PASS | `reputation.test.ts` (Brier, acierto con p = 5000, skill con ancla 0, pares, calibración) |
| T16 | PASS | `decision.test.ts` |
| T17, T35 | PASS | `oracle.test.ts` (con las muestras reales de BCRP y SENAMHI) |
| T18 | PASS | `agent.test.ts` (ids inventados, posteriores al corte, abstención con número) |
| T19 | PASS | `indexer.test.ts` (idempotencia, conflictos sin avanzar el cursor) |
| T20 | PASS | `prepare.test.ts` (otra tx, sin firma, XDR basura, fee-bump, intent vencido) y `rpc.test.ts` (otra red) |
| T21 | PASS | `prepare.test.ts` (envío sin resultado = `submitted`, idempotente); con RPC simulado |
| T26 | PASS (parcial) | `verify.test.ts`: spec, compromiso, tesis y manifest alterados, y resultado distinto en la cadena, dan mismatch; hueco de retención en `indexer.test.ts` |
| T27 | PASS | BCRP (tipo de cambio) y SENAMHI (lluvia) con adaptador y muestra real; `ops:daily` publicó preguntas LIVE con su ancla |
| T28 | PASS | clon limpio, ver arriba |
| T29, T31, T32 | PASS | `thesis.test.ts`, `api.test.ts` / `db.test.ts` / `indexer.test.ts` (revelado), `prepare.test.ts` |
| T30 | PASS | `db.test.ts` y `api.test.ts` (ninguna respuesta filtra probabilidad antes del cierre) |
| T33 | PASS | `anchor.test.ts` |
| T36 | PASS | `proposal.test.ts` |
| T22 | PASS (por script) | `/` y `/q/…` a 360 px y ~200 % de zoom sin desbordamiento horizontal; lectura sin wallet. **NOT RUN** con un lector de pantalla ni en un teléfono real |
| T23, T24 | NOT RUN | rechazo de firma con borrador intacto y recarga de snapshots: están construidos (el formulario conserva el estado) pero no hay prueba de navegador ni se ejecutó con una wallet |
| T25 | **NOT RUN** | ciclo real con wallet y dos direcciones: pendiente de una persona con una extensión instalada |

**Límites que no se ocultan:** no hay tests de navegador automatizados (Playwright); la firma con una wallet real no se ha ejecutado; todas las tesis selladas hasta hoy son de cuentas técnicas; la vía automática del rival de IA (OpenRouter) no se ha ejecutado por falta de clave; sí hay una corrida real entregada por el operador (ADR-040) con su validación probada. T25 es el único caso que decide si el ciclo humano funciona de punta a punta.

## Pagos (4 dic, ADR-043)

`tests/unit/payment-domain.test.ts` (precio fijo, memo, rechazo de monto elegido por el cliente), `payment-tx.test.ts` (XDR real, USDC solo del emisor de Circle, fee-bump), `payment-horizon.test.ts` (Horizon simulado: trustline, `tx_bad_seq` que relee, 404 pendiente) y `payments.test.ts` (PGlite: un solo crédito por hash, patrocinio no repetido, propina repetible como otra tx, trustline, saldo, fila alterada que no se envía). `vitest.config.ts` sube `hookTimeout` y `testTimeout` a 120 s: con 10 s, PGlite fallaba en una máquina cargada sin que el test estuviera mal. `npm run payment:e2e` es manual y no corre en `npm test`. El 4 dic, `npx vitest run --maxWorkers=2`: 45 archivos, 440 passed; `npm run lint` y `npm run typecheck` sin errores.

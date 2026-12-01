# Indexer y reconciliación

**Estado:** P0 · **Versión:** 1.2 · **Fecha:** 2026-12-01

Dos mecanismos: (1) consulta de receipt individual después de cada envío, (2) script `chain:reconcile` que lee eventos del contrato desde deployment ledger y avanza cursor. `getEvents` solo retiene ≈7 días (120.960 ledgers): ejecutar el reconcile al menos una vez al día desde el deploy. Cada evento trae event_id, txHash, ledger y payload. Validar red/contract/schema, decode XDR, guardar raw y proyección en una transacción. Si falta spec/payload, guardar raw y marca huérfano; esperar llegada de contenido y reprocesar. Los `get_question/get_forecast/get_resolution` sirven para verificar estado y reparar. Un receipt SUCCESS no basta si no corresponde al intent.

Pseudocódigo:
```text
load cursor and oldestLedger
if cursor outside retention: mark GAP, do not pretend synced
fetch page filtered by contract
for event in page:
  transaction:
    insert raw event if absent; compare if existing
    apply expected transition/upsert projection if possible
    persist cursor after processed page/event according to RPC cursor semantics
reconcile pending tx hashes; report mismatch and gaps
```
Usar getEvents cursor real (no inventar offset); persistir cursor de página solo al completar todos los eventos de esa página. Un fallo intermedio permite reingestión deduplicada. No saltar eventos desconocidos sin registrar. Si RPC pierde historia, consultar estado y receipts persistidos o indexer alternativo; no afirmar historia completa si hay gap. En demo ejecutar script antes y después, on-demand tras confirmación. Fuente: [getEvents](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getEvents), [getTransaction](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction).

## Implementación (1 dic, HU-19)

`npm run chain:reconcile [-- --full]` (`scripts/chain-reconcile.ts`, lógica en `src/server/chain/`). `--full` relee desde el ledger de despliegue y es idempotente: así se reproyectan los huérfanos.

- **Cursor.** Pide `getEvents` con `startLedger` (primera vez) o con el `cursor` guardado en `sync_state`. **Una página corta no significa «al día»:** el RPC escanea unos 10 000 ledgers por llamada, así que el indexador sigue hasta que el ledger del cursor (el TOID `<ledger·2³²>-<evento>`) alcanza `latestLedger`. Se descubrió contra testnet: con la regla ingenua se perdían eventos recientes.
- **Reloj de revelado.** `sync_state.last_ledger_time` salta a `latestLedgerCloseTime` solo al agotar los eventos; en páginas intermedias llega hasta el último evento procesado. Es el reloj de la regla de revelado (ADR-026).
- **Proyección** (`projection.ts`), todo en una transacción por evento: guarda el evento crudo (`chain_events`, comparando la forma canónica porque `jsonb` reordena claves), y proyecta `QuestionCreated` → OPEN, `ForecastSubmitted` → `forecasts`, `QuestionResolved/Invalidated` → `resolutions` (outcome 0/1/2) y estado terminal, `QuestionCancelled` → CANCELLED. Repetir no duplica.
- **Conflictos** (otro compromiso para la misma versión, `spec_hash` distinto, otra resolución): se informan, no se sobrescriben y **no se avanza el cursor**; el script sale con código 3.
- **Huecos:** un cursor o un despliegue fuera de la retención lanzan `IndexerGapError` (código 2): no se finge historia completa. Un evento de una pregunta que la base aún no conoce se guarda crudo y se cuenta como huérfano; los eventos ajenos a la interfaz se cuentan como desconocidos.
- **Verificado en testnet:** el ciclo DEMO del 1 dic (pregunta, dos tesis, resolución) se proyectó solo desde los eventos, y `--full` sobre la base real dio 0 proyectados, N duplicados y 0 conflictos. Tests en `tests/unit/indexer.test.ts` (PGlite y un RPC falso paginado).

**Actualización bajo demanda** (`src/server/chain/refresh.ts`): el Radar y las rutas públicas llaman a `refreshIfStale` antes de leer. Si el último indexado tiene más de 15 s, una sola petición lo reclama con un `UPDATE` condicional sobre `sync_state.updated_at` (sin carreras), reconcilia con tope de 6 s y los demás leen lo ya indexado. Así el reloj de revelado y los conteos avanzan sin cron y sin que nadie corra el script; un fallo del RPC se registra y nunca rompe la lectura. El script `chain:reconcile` sigue siendo el camino explícito y el que reproyecta con `--full`.

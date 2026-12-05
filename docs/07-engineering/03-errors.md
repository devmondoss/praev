# Errores, reintentos e idempotencia

**Estado:** P0 · **Versión:** 1.0 · **Fecha:** 2026-11-26

Envelope `{"error":{"code":"QUESTION_CLOSED","message":"El plazo de pronóstico terminó.","requestId":"uuid","retryable":false}}`. No stack traces, SQL, prompt ni claves.

| HTTP | Código | Manejo |
|---|---|---|
| 400 | INVALID_INPUT / INVALID_XDR / WRONG_NETWORK / TRUSTLINE_REQUIRED | Corregir input, no retry automático. `TRUSTLINE_REQUIRED`: abrir la línea de USDC de Circle (emisor de testnet) y volver a preparar |
| 404 | QUESTION_NOT_FOUND / PROOF_NOT_FOUND / PAYMENT_NOT_FOUND / INTENT_NOT_FOUND | Mostrar ausencia |
| 409 | QUESTION_CLOSED / SEQ_CONFLICT / TERMINAL / INTENT_MISMATCH / ALREADY_PAID | Refrescar estado, preparar nueva tx solo con confirmación. `ALREADY_PAID`: ese patrocinio ya se cobró |
| 410 | INTENT_EXPIRED | Preparar de nuevo |
| 413 | PAYLOAD_TOO_LARGE | Reducir contenido |
| 429 | RATE_LIMITED | Backoff y Retry-After |
| 502/503 | RPC_UNAVAILABLE / HORIZON_UNAVAILABLE / SOURCE_UNAVAILABLE / DB_UNAVAILABLE | Reintentar lectura, no inventar datos |
| 503 | FAUCET_UNAVAILABLE | El faucet de testnet no está activo (falta `PRAEV_FAUCET_SECRET`) o la cuenta del faucet se quedó sin fondos. No es reintentable; el cliente cae a Friendbot |
| 503 | PAYMENTS_UNAVAILABLE | El patrocinio no está habilitado en este entorno (falta la tesorería pública). No es reintentable; la propina sigue funcionando |
| 500 | INTEGRITY_ERROR / INTERNAL_ERROR | Bloquear verificación, correlación en log |

Idempotencia: intent UUID + expected tx hash; almacenar hash antes de envío o en misma operación lógica; reconciliar por hash si proceso muere. Un submit repetido de mismo envelope no duplica forecast ni acredita dos veces un pago (`payments.tx_hash` es único; ver ADR-043). `NOT_FOUND` permanece unknown/pending hasta expiración y comprobación de ledger; no deducir que jamás se ejecutó. Un nuevo intent tras `bad_seq` no altera p sin usuario. Para create/resolve scripts, verificar estado y confirmar que terminal coincide antes de reintentar. Bloqueos SQL por fila para proyección; conflicto mismatch requiere investigación, no overwrite.

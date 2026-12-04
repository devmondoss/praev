# ADR-043 — Pagos no custodiales en testnet: patrocinio y propina

**Estado:** vigente · **Fecha:** 2026-12-04

No está indexado en `01-adrs.md` a propósito: ese archivo tiene cambios locales del titular que este trabajo no debe pisar. Al integrar, añadir una fila que apunte aquí.

## Contexto

ADR-011 y ADR-030 dejaron el pago fuera del P0. El modelo previsto era un precio fijo por pregunta, pagado por el taker y repartido entre makers según la reputación que **ya tenían**, nunca según si aciertan esa pregunta, en una sola transacción y sin custodia. `docs/06-stellar/07-payments.md` pide lo mismo: sin pool, sin outcome, autorización del usuario, tx verificable y sin doble crédito.

El criterio de la hackatón puntúa el uso de Stellar (contratos, pagos, activos, cuentas). Hasta hoy praev usa la red como registro. Hace falta un pago real en testnet que no convierta el producto en una apuesta.

## Decisión

Se implementa el riel de pago, no el reparto.

1. **Patrocinio (`sponsor`).** Quien decide paga un precio fijo para publicar o patrocinar una pregunta o una propuesta. El destino es `PRAEV_TREASURY_ADDRESS`, una cuenta pública. No es un pozo: praev no redistribuye ese dinero según el resultado y no lo custodia (la wallet del pagador firma; el servidor no tiene la clave).
2. **Propina (`tip`).** Transferencia directa de la wallet del pagador a un maker que ya tiene una tesis sellada. Reconoce trabajo publicado. No es un premio por acertar la pregunta citada.

Activos, solo en testnet: XLM nativo y USDC emitido por Circle (`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, verificado el 4 dic 2026). Precios fijos: patrocinio 10 XLM o 1 USDC; propina 1 XLM o 1 USDC. El cliente no envía el monto. La base rechaza cualquier otro.

El mismo patrón que las tesis: el servidor arma la tx sin firmar, guarda el hash y solo envía el sobre firmado si el hash coincide. Horizon tiene que devolver el mismo monto, activo, destino y memo hash. El hash de la tx es único en `payments`: la misma transacción no se acredita dos veces. Un patrocinio ya confirmado de la misma cuenta y la misma referencia tampoco se cobra otra vez.

El memo hash es `SHA-256` del preimage `praev.pay.v1` (ver `07-payments.md`). Ata el pago a la entidad de praev. La red sigue bloqueada a testnet.

No hay path payment ni SEP-24/SEP-6 en el producto: el pagador ya tiene el activo y praev no es un anchor. Un script de evidencia puede comprar USDC de prueba en el DEX solo para fondear una cuenta nueva, y el pago que se acredita sigue siendo un `payment` clásico.

## Alternativas descartadas

- **Reparto por reputación previa en esta entrega.** Sigue siendo el modelo de ADR-030, y este riel es lo que lo hace posible después (precio fijo, varios destinatarios, misma verificación). Meter el reparto ahora exige un snapshot de reputación y varias operaciones con calidad de producción. No cabe sin custodia ni sin apuro.
- **Escrow o pozo en el contrato.** Lo prohíbe el contrato de trabajo: praev no retiene fondos ni paga según el resultado.
- **Monto libre.** Se parece a una apuesta. El precio es una tabla.
- **Llamar USDC a un activo propio.** El documento lo prohíbe. Si el emisor no es el de Circle en testnet, se rechaza.
- **SAC o path payment como camino del producto.** USDC en Stellar es un activo clásico; un pago directo se verifica en Horizon. El SAC (`CBIELTK6…`) existe y no hace falta para transferir.

## Consecuencias

- Nuevas rutas `POST /api/v1/payments/prepare`, `POST /api/v1/payments/submit` y `GET /api/v1/payments/{hash}`.
- Migración `003_payments.sql`. Hay que aplicarla en Neon antes de que las rutas escriban.
- En Vercel, `PRAEV_TREASURY_ADDRESS` (pública). Si se acepta USDC, esa cuenta necesita la trustline de Circle. No hay clave nueva en el servidor.
- `STELLAR_HORIZON_URL` es opcional y solo admite `https://horizon-testnet.stellar.org`.
- El reparto por reputación previa sigue pendiente. Los pagos no entran al score.
- Testnet, sin valor real. Hay que decirlo en la respuesta y en el README.

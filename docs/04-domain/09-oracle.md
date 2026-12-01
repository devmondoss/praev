# Oracle Engine: resolución auditable

**Estado:** P0 operador autorizado · **Versión:** 1.2 · **Fecha:** 2026-12-01

Diferencias: curador decide qué se pregunta; fuente predictiva informa p; data adapter obtiene observación; resolver aplica regla; reputación evalúa. Soroban no hace peticiones HTTP. Resolver lee fuente congelada y evidencia, normaliza, calcula y firma outcome. En P0 confianza explícita en wallet resolver y revisión humana; no red descentralizada.

Flujo: comprobar ledger t≥resolveAfter; recuperar spec y hash; fetch allowlisted o cargar archivo autorizado; verificar dataset, timestamps, unidades y cobertura; calcular entero; construir manifest; mostrar preview al operador (sum, threshold, outcome, source, hash); confirmar; simular tx; firmar; esperar SUCCESS; reconciliar; calcular score. Si datos ausentes o ambiguos, esperar hasta resolveBy o invalidar según regla. No sustituir con una fuente improvisada. Si source revisa dato después, conservar primera publicación elegible según policy. No editar terminal; registrar corrección explicativa fuera de cadena y no usar ese caso en análisis futuros sin política explícita.

El operador no puede resolver por haber pronosticado; se usan identidades separadas, y el contrato excluye resolver como forecaster. Un operador comprometido puede mentir: prueba de firma no prueba verdad. P1 comité, disputas, auditoría externa. Aceptación: evidencia reproducible, resultado coincide regla, tx autenticada, error de datos no se vuelve NO.

## Implementación (1 dic, HU-12, HU-24, HU-44)

Código: regla en `src/domain/oracle/rule.ts`, adaptadores puros en `src/domain/oracle/adapters/`, orquestación en `src/server/oracle/`, CLI `npm run question:resolve`.

- **Regla `sum`/`single`.** Entrada: observaciones `{start,end,value|null}` ya en la escala de la spec (enteros). `single`: un valor que cubre la ventana; `n.d.` o ausencia es faltante, dos valores el mismo día invalidan, la igualdad con el umbral es NO. `sum`: sin solapes ni cruces del borde; completa → `suma > umbral`; con faltantes, `partial_yes_else_invalidate` da SÍ solo si la suma parcial ya supera el umbral (ADR-023), si no INVALID; con `invalidate`, siempre INVALID. Cada INVALID lleva un `invalidKind` (`missing`, `overlap`, `out_of_window`, `malformed`): un error de datos nunca es un NO.
- **Espera, no invalidación.** Con un faltante y la ventana de resolución abierta (`t ≤ resolveBy`), el preview queda `pending_data` y no se firma; solo vencido `resolveBy` se invalida (el contrato no permite `resolve` fuera de la ventana). Un solape o dato mal formado se invalida de inmediato.
- **Manifest `praev.resolution.v1`** (`manifest.ts`): pregunta, `specHash`, fuente, hash SHA-256 de los bytes exactos de cada respuesta, observaciones, regla, resultado y reloj del ledger. `evidence_hash = SHA256(c14n(manifest))` es lo que se ancla; se guarda en `resolution_payloads` y los bytes de la fuente en `evidence`, ambos **antes** de firmar.
- **CLI.** `question:resolve -- <id>` o `-- --due` (lote de `fx_daily` vencidas). Comprueba `t ≥ resolveAfter` con el reloj del ledger, recupera la evidencia, muestra valor, umbral, resultado, fuente y hash, pide escribir `SI` (o `--yes`), firma con la identidad `resolver` del keystore, espera SUCCESS con su evento, relee `get_resolution` y reconcilia. Sin terminal y sin `--yes` falla. DEMO muestra «Simulación técnica, no observación oficial».
- **Adaptadores:** BCRP (`fx_daily` PE; número leído como texto, 14 decimales exactos), SENAMHI (parser horario con normalización a 0,1 mm, probado con la muestra real; aún sin fetch ni plantilla LIVE) y fixture DEMO. Una fuente sin adaptador (BR, AR, LIVE de lluvia) falla: no se improvisa otra.
- **Verificado en testnet (1 dic):** ciclo DEMO completo, con resolución YES (12 + 16 = 28 mm > 25) y `SHA-256(manifest)` igual al `evidence_hash` de la cadena.

**Operación diaria (1 dic):** `npm run ops:daily` encadena reconciliar, resolver lo vencido y publicar por delante; ver [09-operations](../07-engineering/09-operations.md). El adaptador de SENAMHI ya hace `fetch` (host en la allowlist) y resolvió con la muestra real en tests; la primera resolución LIVE de lluvia será la ventana del 2 dic.

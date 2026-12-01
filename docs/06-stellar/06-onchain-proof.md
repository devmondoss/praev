# Prueba on-chain: garantías y límites

**Estado:** P0 · **Versión:** 1.2 · **Fecha:** 2026-12-01

La prueba vincula pregunta congelada, compromiso de tesis autenticado antes de cutoff, tesis revelada que coincide con ese compromiso, outcome autorizado y evidencia. Brier puede recalcularse desde esos datos. Un tercero puede cotejar tx/ledger y bytes. La identidad es técnica, no certificación de humanidad; la evidencia puede ser falsa si resolver miente; el testnet no es garantía de permanencia. No afirmar que blockchain conoce clima.

**Sellado (ADR-026, reemplaza a ADR-006).** En P0 la cadena guarda solo el compromiso de cada versión; praev guarda la tesis y la revela al cierre. Es una sola firma por versión, sin segunda transacción de revelado. Garantías: nadie puede cambiar una tesis después de sellarla ni fecharla hacia atrás; antes del cierre la cadena no revela la probabilidad. Límites: praev ve las tesis antes del cierre y podría filtrarlas o perder alguna. Mitigaciones: el número de compromisos es público, así que una tesis no revelada se nota (`unrevealed`); el maker conserva su recibo de sellado y puede revelarla él mismo; los logs nunca contienen payloads. No llamar “inmutable” a decisiones localStorage. No afirmar credencial on-chain si solo se calcula score en UI.

Futuro: revelado on-chain o cifrado con time-lock para no depender de praev antes del cierre, preguntas privadas, salt criptográfico 32 bytes, ventanas distintas antes de observación, recuperación y consecuencias de no revelar; atestaciones firmadas/portables, resolver múltiple, modelo de disputas. No implementar ni simularlos como funcionalidades P0. Criterio: verificador explica exactamente qué coincide y qué no pudo verificar.

## Implementación del verificador (1 dic, HU-38)

Ruta `/verify/[id]` y `src/lib/verify.ts`. El servidor solo entrega los bytes (`/proof/{id}` y `/forecasts`); **el navegador recalcula todo y lo compara con el contrato** leído por el RPC público (`src/lib/chain-reader-browser.ts`, simulación sin wallet):

1. `SHA-256(spec)` = `specHash`, forma canónica `praev-c14n-v1` y esquema `praev.question.v2`.
2. `chainId = SHA-256(UUID)`.
3. `get_question` guarda el mismo `specHash`, curador, resolvedor y tiempos.
4. Cada compromiso de `forecasts` existe en `get_forecast` con el mismo valor.
5. Cada tesis revelada abre su compromiso (`SHA-256` de su forma canónica).
6. `get_resolution` registra el mismo resultado y `evidence_hash`; `SHA-256(manifest)` es ese `evidence_hash`; el manifest usa la misma spec, umbral y regla; **recalcular la regla con sus observaciones da el mismo resultado**; y coincide con el de la cadena.

Lo que aún no está pasando por el navegador: los bytes de la fuente (BCRP, SENAMHI) que respaldan las observaciones; hoy se verifican contra su SHA-256 en el manifest, y los bytes se guardan en `evidence`. Cada comprobación inconsistente se marca como fallo (probado con spec, manifest, compromiso, tesis y resultado manipulados). Verificado contra testnet con el ciclo DEMO: las 12 comprobaciones pasan.

**Bytes de la fuente (1 dic):** el verificador ya baja la evidencia de la resolución (`/evidence/{id}/content`) y comprueba que el SHA-256 de cada archivo coincide con el del manifest y que, releídos con el adaptador de la fuente (BCRP, SENAMHI o el fixture DEMO), dan **las mismas observaciones** del manifest. Lo único que sigue siendo confianza: que la fuente oficial publicó lo que publicó el día de la descarga (el hash prueba qué bytes se usaron, no que la fuente tenga razón).

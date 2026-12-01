# Sprint 1 · Ciclo on-chain

**Fechas:** viernes 27 – domingo 29 nov 2026 · **Objetivo:** una pregunta DEMO se crea, recibe tesis selladas y se resuelve en Stellar Testnet desde la CLI; las primeras preguntas LIVE (tipo de cambio y lluvia) están publicadas con su ancla, y la app las muestra en el Radar.

**Hito del Hub al cerrar:** Integración Stellar en testnet (10), solicitado al terminar HU-17.

## Sprint backlog

| Historia | Pts | Día | Estado | Tareas |
|---|---:|---|---|---|
| HU-08 · Canonicalización, hashes y sellado de la tesis | 5 | Vie 27 | Hecha | `praev-c14n-v1`, SHA-256 con Web Crypto, `chainId`, `ThesisPayload` con Zod, sal CSPRNG, compromiso, vectores T12, T13 y T29 |
| HU-07 · QuestionSpec v2 validada | 5 | Vie 27 | Hecha | Zod, catálogo de categorías, ISO país, tiempos, `sum`/`single`, `specHash` |
| HU-13 · `create_question` | 5 | Vie 27 | Hecha | Constructor, auth del curador, validaciones, tests T01–T04 |
| HU-14 · `submit_forecast` con compromiso | 5 | Vie 27 | Hecha | Auth del maker, roles excluidos, `seq`, cierre, tests T05–T08 |
| HU-26 · Shell y sistema visual | 3 | Vie 27 | En revisión: falta probar 360 px y zoom 200 % en navegador | Tokens, header, footer, foco, 360 px |
| HU-15 · Resolver, invalidar, cancelar | 3 | Sáb 28 | Hecha | Ventana, estado terminal, T09–T11 |
| HU-16 · Eventos y TTL | 2 | Sáb 28 | Hecha | `#[contractevent]`, `extend_ttl` ≥ 518 400 |
| HU-17 · Despliegue oficial y bindings | 3 | Sáb 28 | Hecha: `CD6NNKKS…KY5X` | `deployment.json`, bindings TS, pedir hito |
| HU-18 · Migración inicial y repositorios | 3 | Sáb 28 | Hecha: aplicada en Neon | `001_initial.sql`, regla de ocultar payloads antes del cierre |
| HU-22 · CLI de preguntas | 3 | Sáb 28 | Hecha: DEMO publicada en testnet (tx `d864f0c9…`); el ancla se engancha con HU-46 | `question:create` y `question:fx`, misma función que la API |
| HU-45 · Spike FX BR, CO, AR | 2 | Sáb 28 | Hecha: GO PE, BR, AR · NO-GO CO | GO/NO-GO por fuente |
| HU-27 · Radar con datos tipados | 3 | Sáb–Dom | Hecha: lee la base real y el conteo de tesis sale del indexador | Tarjetas, filtros, DEMO visible |
| HU-44 · Adaptadores SENAMHI y BCRP | 3 | Dom 29 | Parcial: BCRP y fixture completos; SENAMHI solo el parser (sin fetch ni plantilla LIVE) | Bytes exactos, normalización |
| HU-46 · Ancla histórica | 2 | Dom 29 | Parcial: `anchor.v1` de `fx_daily` hecha; `precipitation` pendiente | `anchor.v1` para `fx_daily` y `precipitation` |
| HU-12 · Regla `sum`/`single` | 3 | Dom 29 | Hecha: `rule.ts`, T17 y T35, muestras reales de BCRP y SENAMHI | T17, T35, muestras reales |
| HU-19 · Indexador de eventos | 5 | Dom 29 | Hecha (1 dic): `chain:reconcile` con cursor real; proyectó el ciclo DEMO en testnet | Cursor `getEvents`, reconciliación |
| HU-20 · Endpoints públicos | 3 | Dom 29 | Hecha (1 dic): `/questions`, `/questions/{id}`, `/forecasts`, `/proof/{id}`, `/health` | Preguntas y pronósticos, errores estándar |
| HU-23 · Semilla DEMO | 2 | Dom 29 | Hecha (1 dic): `demo:seed` ejecutado en testnet | `demo:seed` con cierre a +15 min, fixtures etiquetados |
| HU-24 · CLI de resolución | 5 | Dom 29 | Hecha (1 dic): `question:resolve` con preview, confirmación y lote; resolvió la DEMO en testnet | Manifest, preview, confirmación, lote `fx_daily` |
| HU-25 · Preguntas LIVE publicadas | 3 | Dom 29 | En curso: 3 preguntas LIVE de tipo de cambio PE (2, 3 y 4 dic) publicadas con su ancla; las del 30 nov y 1 dic se perdieron; falta la lluvia | FX del 30 nov al 3 dic y lluvia, con ancla |

**Compromiso:** 68 puntos. Si a fin de un día vamos con más de medio día de retraso, se aplica el [orden de recorte](../06-scrum.md#7-capacidad-y-plan-de-recorte).

## Daily log

### 27 nov
- Ayer: S0 cerrado (12/12) y reenfoque documentado en ADR-024 a ADR-030.
- Hoy: HU-08, HU-07, HU-13, HU-14, HU-26.
- Bloqueos: ninguno.
- Cierre: HU-08, HU-07, HU-13 y HU-14 hechas (20 pts); HU-26 en revisión (3 pts) hasta probar 360 px y zoom 200 % en navegador. 66 tests Vitest y 17 tests del contrato en verde; shell desplegado en praev.vercel.app con health ok. Ajuste: `relevance` y `relevanceReason` entran a QuestionSpec v2 para que HU-07 pueda exigir la justificación.

### 28 nov
- Ayer: HU-08, HU-07, HU-13 y HU-14 hechas; HU-26 en revisión.
- Hoy: HU-15, HU-16, HU-17, HU-18, HU-22, HU-45 y la parte del sábado de HU-27.
- Cierre: HU-15, HU-16, HU-17, HU-18, HU-22 y HU-45 hechas (16 pts; acumulado 36/68). Contrato oficial `CD6NNKKS…KY5X` en testnet con `deployment.json`; migraciones 001 y 002 aplicadas en Neon; primera pregunta (DEMO, tx `d864f0c9…`) publicada con `question:create` y visible en el Radar de producción. 26 tests del contrato y 112 de Vitest en verde. Hallazgos: el SDK no da el nombre del error del contrato (se lee el código); postgres.js serializa `jsonb` con `JSON.stringify` (migración 002); la API del BCRP publica hasta 14 decimales (escala 10^14); TRM de Colombia NO-GO.
- Bloqueos: ninguno. Pendiente del equipo: pedir el hito «Stellar testnet» en el Hub y probar HU-26 en navegador.

### 1 dic
- Hoy: rediseño visual móvil primero de shell y Radar (ADR-032): shadcn/ui, barra inferior, filtros en hoja, tarjeta reducida y nueva tipografía. Sin cambios de contrato, base ni reglas de producto.
- Segunda pasada (ADR-033): estilo fintech con tema claro y oscuro, mosaicos de estado y categoría, cifra real de abiertas y barra inferior flotante.
- Tercera pasada (ADR-034): marco móvil de 430 px también en escritorio, pestañas inferiores siempre, JetBrains Mono y cuadrícula de celdas con bordes compartidos. Tarjetas de pick pendientes del diseño del equipo.
- Cuarta pasada (ADR-035): boleto de pick a partir de la referencia del equipo (`src/components/pick/pick-ticket.tsx`, modelo en `src/lib/pick-ticket.ts`, banco en `/muestras/pick` solo en desarrollo). Oculta la probabilidad hasta el revelado; queda por integrar en HU-28 y HU-31/HU-32.
- Quinta pasada (ADR-036): el aviso legal pasa a una introducción de primera visita (carrusel de 4 pasos) y el pie conserva «Cómo funciona».
- Backend (HU-19/20/23/24/25): ciclo completo ejecutado en testnet el 1 dic: pregunta DEMO de lluvia, dos tesis selladas (`0bdca58e…`, `afd121cb…`), revelado al cierre (mediana 6500) y resolución YES (`4f15be46…`) con `SHA-256(manifest)` igual al `evidence_hash` de la cadena. Tres preguntas LIVE de tipo de cambio PE (2, 3 y 4 dic) publicadas con ancla `anchor.v1`. 208 tests Vitest.
- Cierre: 136 tests Vitest, lint, typecheck y build en verde; revisión visual con navegador sin interfaz a 390 px en ambos temas. La hoja de Modo abierta y el zoom 200 % siguen sin probarse a mano (HU-26).

## Review

Pendiente (dom 29).

## Retrospectiva

Pendiente (dom 29).

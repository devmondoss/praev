# Mapa de navegación y rutas

**Estado:** P0 · **Versión:** 1.3 · **Fecha:** 2026-12-01

| Ruta | Contenido | Permiso |
|---|---|---|
| `/` | Radar, filtros, estados | Público |
| `/q/[id]` | Pregunta, forecasts, impacto, evidencia, decisión demo | Público, firma para forecast |
| `/makers` y `/makers/[address]` | Lista de makers y perfil con métricas por categoría y horizonte, separación demo/live | Público |
| `/proponer` | Propuesta de pregunta del taker, firmada con wallet | Público con wallet |
| `/verify/[id]` | Prueba, especificación, resolución, hashes, tx | Público |
| `/methodology` | Cómo se selecciona, pronostica y resuelve; límites | Público |

Cabecera con wordmark `praev.`, Radar, Makers, Proponer, Metodología, indicador Testnet y conectar wallet. Decisión y resolución no requieren rutas nuevas: secciones del detalle. Admin por CLI en P0; no sidebar enterprise ni wallet balance. Footer con enlaces a «Cómo funciona», fuentes y repositorio; el disclaimer vive en la introducción de la primera visita ([10-onboarding](10-onboarding.md)), que el enlace «Cómo funciona» reabre. En móvil, la navegación son cuatro pestañas fijas abajo, en móvil y en escritorio (ADR-034) y los botones de firma miden 44 px. Deep links conservan ID exacto y muestran 404 honesto cuando no existe.

**Implementado (1 dic):** `/` Radar, `/q/[id]` detalle con formulario y simulador, `/verify/[id]`, `/makers` y `/makers/[address]`, `/proponer` (propuesta firmada con la wallet) y `/methodology`.

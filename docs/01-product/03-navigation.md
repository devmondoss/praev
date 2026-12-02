# Mapa de navegación y rutas

**Estado:** P0 · **Versión:** 1.5 · **Fecha:** 2026-12-01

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

**Cabecera y pie (1 dic, ADR-037):** el botón de wallet de la cabecera funciona: conecta y, ya conectada, muestra la dirección abreviada y abre sus detalles. El pie suma **Primeros pasos**, que reabre la guía del Radar. El marco se ensancha desde 768 px (720 px) y 1024 px (960 px); las pestañas inferiores siguen fijas dentro del mismo marco.

**Wallet y pestañas (2 dic, ADR-038):** la sesión de wallet se recupera sola al abrir la página; el botón de la cabecera muestra la dirección y su diálogo, el saldo. `/q/[id]` pasa a cuatro pestañas (Tesis, Datos, Decisión, Prueba).

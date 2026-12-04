# Mapa de navegación y rutas

**Estado:** P0; etiquetas y acceso guiados por tarea (ADR-045) · **Versión:** 1.6 · **Fecha:** 2026-12-04

| Ruta | Contenido | Permiso |
|---|---|---|
| `/` | Radar, filtros, estados | Público |
| `/q/[id]` | Pregunta, forecasts, impacto, evidencia, decisión demo | Público, firma para forecast |
| `/makers` y `/makers/[address]` | Lista de makers y perfil con métricas por categoría y horizonte, separación demo/live | Público |
| `/proponer` | Propuesta de pregunta del taker, firmada con wallet | Público con wallet |
| `/verify/[id]` | Prueba, especificación, resolución, hashes, tx | Público |
| `/methodology` | Cómo se selecciona, pronostica y resuelve; límites | Público |

La navegación inferior tiene cuatro destinos con nombres cotidianos: **Preguntas**, **Historial**, **Proponer** y **Guía**. La cabecera mantiene marca, estado Testnet, ayuda y acceso a la wallet. En la portada se puede explorar y verificar sin conectarse; la wallet se necesita al firmar. La introducción de primera visita conserva los límites del producto y se puede reabrir desde «Cómo funciona» ([10-onboarding](10-onboarding.md)). Decisión y resolución siguen dentro del detalle de pregunta. Admin por CLI en P0; no sidebar enterprise ni saldo de wallet. Los enlaces internos conservan el ID exacto y muestran 404 cuando no existe.

**Implementado (1 dic):** `/` Radar, `/q/[id]` detalle con formulario y simulador, `/verify/[id]`, `/makers` y `/makers/[address]`, `/proponer` (propuesta firmada con la wallet) y `/methodology`.

**Cabecera y pie (1 dic, ADR-037):** el botón de wallet de la cabecera funciona: conecta y, ya conectada, muestra la dirección abreviada y abre sus detalles. El pie suma **Primeros pasos**, que reabre la guía del Radar. El marco se ensancha desde 768 px (720 px) y 1024 px (960 px); las pestañas inferiores siguen fijas dentro del mismo marco.

**Wallet y pestañas (2 dic, ADR-038):** la sesión de wallet se recupera sola al abrir la página; el botón de la cabecera muestra la dirección y su diálogo, el saldo. `/q/[id]` pasa a cuatro pestañas.

## Lenguaje visible y recorrido (4 dic, ADR-045)

La ruta por defecto es **Preguntas → pronosticar → comprobar el registro**. La portada enlaza a las preguntas y a un caso resuelto disponible; no exige conectar wallet para leer. El detalle usa las pestañas **Pronosticar / Pronósticos**, **Evidencia**, **Decisión** y **Verificar**. El historial sustituye el título «Makers» en la navegación; dentro de cada pantalla se conserva LIVE/DEMO como etiqueta del modo. La guía técnica se titula «Cómo funciona PRAEV».

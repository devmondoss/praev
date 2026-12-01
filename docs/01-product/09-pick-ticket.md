# Boleto de pick

**Estado:** P0; componente y banco de diseño listos, sin integrar a pantallas reales · **Versión:** 1.0 · **Fecha:** 2026-12-01

La tesis de un maker se muestra como un boleto impreso (ADR-035). Toma la silueta de la referencia que trajo el equipo: dos talones de bordes muy redondeados unidos por una línea perforada, agujeros de troquel, la categoría en grande dentro de una órbita, datos en rejilla dentro de un marco, damero, código de barras y sello con esquinas de encuadre. El contenido es de praev, no de la referencia.

## Dónde se usa

- **Recibo de sellado** (B10, HU-31/HU-32): lo que ve el maker al confirmar la transacción, junto a la descarga del recibo.
- **Detalle de la pregunta** (HU-28): una tesis por boleto; sellada antes del cierre y revelada después.
- **P1, pago del taker** (ADR-030): el mismo boleto es lo que recibe quien paga por la pregunta. El precio sigue siendo por pregunta y se reparte por reputación previa; el boleto no se vende por separado.

## Contenido

| Zona | Dato | Regla |
|---|---|---|
| Talón superior | `DEMO` (si aplica), «praev · Tesis sellada/revelada» | DEMO siempre antes del título |
| | Palabra grande | `FX`, `IPC`, `LLUVIA` por subcategoría; si no hay, la primera palabra de la macro |
| | `+ Subtítulo +`, pregunta completa, región y país | la pregunta no se recorta |
| Talón inferior | Fuente que resuelve y serie o estación | de `spec.source` |
| | Cierre: día, mes y hora | hora de Lima (PET), con `<time datetime>` |
| | Rejilla: versión, modo, autor (H/IA), ledger, probabilidad, factores | sin ledger: «—» y «sin confirmar» |
| | Pie: maker, hash, red, tx | la tx enlaza al explorador solo si existe; sin tx, «Pendiente» |
| | Código de barras | una barra por nibble del compromiso; decorativo, con el compromiso completo como texto accesible |

**Sellado (ADR-026):** antes del cierre, probabilidad y factores salen como «▮▮» y el lector de pantalla oye «sellada hasta el cierre». El modelo (`src/lib/pick-ticket.ts`) solo recibe la tesis abierta cuando el servidor ya la reveló; si la tesis no es de esa pregunta, maker y versión, falla. Revelada, la probabilidad sale exacta en porcentaje (`6250` bps → «62,5%»), sin redondear y sin verde ni rojo.

## Estilo

Los colores son los del boleto impreso y no cambian con el tema: tinta `#111210`, tinta suave `#3d3f38`, papel `#ecece7` y cinco tonos holográficos (celeste, lavanda, menta, lima pálido, hielo) en gradientes radiales con grano SVG. Los tokens viven en `.pick-ticket` de `src/app/globals.css`; `tests/unit/pick-ticket.test.ts` comprueba que la tinta y la tinta suave superan 4,5:1 sobre el papel y sobre cada tono. Un anillo de 5–10 % de negro separa el boleto del fondo claro. Ancho máximo 340 px, centrado en el marco de 430 px; JetBrains Mono como el resto de la app (ADR-034).

## Banco de diseño

`/muestras/pick` muestra la tesis A del escenario DEMO (03-demo-fixture: 7000 bps, ancla 5000, un factor `up`) sellada y revelada. El compromiso es real, calculado con `sealThesis` con una sal fija, y el maker es una clave derivada de una semilla fija. No hay ledger ni transacción, y la ruta devuelve 404 en producción.

## Pendiente

- Integrarlo en el recibo de sellado (HU-31/HU-32) y en el detalle de la pregunta (HU-28) cuando existan esas pantallas.
- Estado resuelto (outcome y Brier) cuando exista la resolución en la UI.
- Probar a mano el zoom al 200 % y el lector de pantalla. Revisado con navegador sin interfaz a 390 px en ambos temas el 1 dic.

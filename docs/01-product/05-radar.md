# Pantalla Radar

**Estado:** P0; recorrido móvil de exploración y demostración (ADR-045) · **Versión:** 2.1 · **Fecha:** 2026-12-05

Objetivo: entender en menos de 20 segundos qué futuro merece atención. Encabezado: “Anticipa lo que importa” + subtítulo sobre consecuencias y pruebas; banner testnet. Filtros `LIVE / DEMO / todos`, estado (abierta/resuelta), dominio clima/abastecimiento. 1–3 tarjetas reales si están validadas, más fixture identificado; no rellenar catálogo con falsos datos.

Tarjeta: pregunta exacta, región, deadline PET, relevancia cualitativa, probabilidad agregada o “sin pronósticos”, número de participantes, estado de registro, resumen humano/económico, fuente de resolución y CTA “Explorar”. Baseline separado, no número de mercado. Si no hay forecasts, mostrar vacío y no 50% como consenso.

Orden: preguntas abiertas por fecha de cierre y relevancia editorial; demo separada y nunca primera si se confunde con live. Sin trending por volumen. Criterio: visitante accede al detalle sin conectar wallet; loading/error no borra etiqueta de demo; no muestra probabilidad inventada.

## Implementación (28 nov, HU-27)

`src/app/page.tsx` lee la proyección real de Postgres (`src/server/radar.ts`) dentro de `<Suspense>`, con la hora de la petición vía `connection()`. No hay datos de ejemplo: si no hay preguntas, lo dice. El modelo puro está en `src/lib/radar.ts`.

- **Filtros como enlaces** (`?modo=LIVE|DEMO`, `?estado=open|closed|resolved|all`, `?categoria=<macro habilitada>`): funcionan sin JavaScript y se comparten; un valor desconocido cae al defecto (todas, abiertas, todas). El dominio se filtra por las macros habilitadas, no por «clima/abastecimiento».
- **Orden:** LIVE antes que DEMO (en secciones separadas; la DEMO nunca encabeza), luego cierre más próximo, relevancia alta primero e id como desempate.
- **Tarjeta:** etiqueta LIVE o «DEMO · datos de prueba, no cuenta en rankings» antes del título, fase, categoría y país, pregunta exacta, cierre en PET, relevancia con su justificación, fuente de resolución, resumen de impacto y enlace a la tx de creación en el explorador.
- **Señal sin números inventados:** antes del cierre, «N tesis selladas · el consenso se revela al cierre»; después, «consenso pendiente de revelado». Si el indexador (HU-19) aún no corrió, «conteo pendiente del indexador» en vez de un 0 no verificado. Ninguna etiqueta lleva porcentaje; un test lo comprueba.
- **CTA:** «Ver prueba on-chain» mientras no exista el detalle `/q/[id]`; «Explorar» se añade con la pantalla de pregunta para no enlazar a un 404.
- **Error:** si la base no está configurada o falla, la página muestra el aviso y conserva los filtros; no rompe el shell.

## Rediseño móvil (1 dic, ADR-032)

La lista y las reglas de arriba no cambian; sí su presentación, detallada en [04-visual-system](04-visual-system.md). Filtro de estado como control segmentado de tres opciones (se quitó «Todas») y modo/categoría en una hoja inferior. La tarjeta se reduce a etiqueta, pregunta, cierre relativo, señal breve, fuente y «Prueba»; `signalLabel` (texto largo con «el consenso se revela al cierre») queda para el detalle. El texto largo del encabezado se retiró: el principio de revelado vive en Metodología.

## Estilo fintech (1 dic, ADR-033)

El orden y las reglas no cambian. Arriba va la cifra real de abiertas (`radarSummary`), luego los mosaicos de estado y modo (la categoría pasa a sus propios mosaicos con conteo, `countByCategory`, que sigue estado y modo pero no la categoría). Detalle visual en [04-visual-system](04-visual-system.md). Nada de lo mostrado se inventa: sin abiertas, «0» y «Ninguna abierta ahora».

## Marco móvil y cuadrícula (1 dic, ADR-034)

Mismo contenido y orden, ahora en una columna de 430 px con estados y categorías como celdas de cuadrícula y secciones `// LIVE` / `// DEMO`. La tarjeta de pregunta es provisional hasta recibir el diseño de pick; ya no muestra la fuente en el pie.

## Enlace al detalle (1 dic)

La tarjeta ya lleva «Explorar» hacia `/q/[id]`; la prueba on-chain queda como icono secundario.

## Radar simple y guía (1 dic, ADR-037)

Reglas de orden, filtros por URL y señal sin números inventados: sin cambios. Cambia la presentación: encabezado «Radar» con una línea de contexto real (`RadarSummary`), la tarjeta **Primeros pasos** ([10-onboarding](10-onboarding.md)), estado como control segmentado y una fila de etiquetas con color por tema y el modo LIVE/DEMO (se retiraron la cifra gigante, la hoja de Modo y los mosaicos de categoría). La sección DEMO explica que son preguntas de práctica. La tarjeta es un único enlace al detalle. El anclaje `#preguntas` lleva a los filtros desde la guía. Detalle visual en [04-visual-system](04-visual-system.md).

## Menos scroll y DEMO discreta (2 dic, ADR-038)

Cada sección muestra las cuatro primeras tarjetas y un «Ver N más» (un `<details>`, sin JavaScript). Se quitó la fila de modo: LIVE y DEMO se separan solas, y `?modo=` sigue siendo válido por URL. Con preguntas LIVE a la vista, las DEMO quedan en un bloque plegado «Ejemplos DEMO · N» al final; si no hay LIVE en ese estado (p. ej. «Resueltas» antes de que resuelva la primera real) o se pide `?modo=DEMO`, se muestran abiertas. La etiqueta DEMO de cada tarjeta no cambia. Los títulos se muestran sin los segundos «:00».

## La pregunta como protagonista (2 dic, ADR-039)

La tarjeta lleva un borde lateral del color del tema y un icono de evento en un recuadro tintado junto a las etiquetas; el título ocupa todo el ancho en grande y, debajo, una franja gris con el cierre y la señal («Sé el primero en pronosticar», «N pronósticos sellados» o, si ya se resolvió, «Resultado: SÍ/NO»). El país ya no se repite en la tarjeta (está en el detalle).

## Recorrido legible y un caso para explorar (4 dic, ADR-045)

- La portada empieza con el propósito del producto y dos acciones: **Explorar preguntas** y **Cómo funciona**. Leer y comprobar siguen disponibles sin wallet.
- Un enlace lleva a una pregunta resuelta para mostrar el recorrido completo. Se elige desde los datos cargados; su etiqueta LIVE o DEMO sigue visible y el enlace no fabrica un caso.
- Los títulos de sección explican qué lista se ve: «Preguntas LIVE» y «Ejemplos DEMO». La nota DEMO recuerda que son datos de prueba y no cuentan en rankings reales.
- El estado permanece a la vista; el filtro por tema se pliega y muestra el tema activo en su título. Los enlaces conservan los filtros en la URL.
- Se muestran tres preguntas por grupo antes de **Ver N más**. El control sigue disponible abierto para poder plegar la lista.
- Las tarjetas conservan pregunta, categoría, estado, hora de cierre y señal. Los bordes son redondeados y el título ocupa el área táctil completa.

## Explorar el catálogo por evento (4 dic, ADR-045)

Con el catálogo amplio, el Radar añade búsqueda por texto y filtros en dos niveles para que una persona encuentre un evento sin recorrer la lista completa. La búsqueda ignora mayúsculas y tildes y consulta título, categoría, subcategoría, país, región, fuente, beneficiarios y contexto de decisión. Los filtros de estado, categoría y evento siguen en la URL y funcionan sin JavaScript. El conteo de cada categoría y evento responde al estado y modo elegidos, mientras la búsqueda solo reduce los resultados.

## Destacadas y resultado en la tarjeta (4 dic, ADR-046; la selección cambió en ADR-048, abajo)

- **Destacadas** (`featuredQuestions`, `src/lib/radar.ts`): hasta tres preguntas LIVE abiertas con `relevance: high` en su especificación y más de 24 h por delante, las más próximas primero y una por subcategoría mientras haya variedad. Aparecen antes de la búsqueda y los filtros, solo en la vista por defecto (Abiertas, sin búsqueda ni tema), y no se repiten en «Más preguntas LIVE». La relevancia es la de la spec; no se inventa nada.
- **Resultado:** `loadRadar` lee `outcome` de `resolutions` para las preguntas terminales; la tarjeta enseña «Resultado: SÍ», «Resultado: NO» o «Invalidada». Sin dato cargado cae al conteo. Una pregunta abierta nunca muestra resultado.
- **Verificar:** bajo «Ver un caso resuelto», el enlace «Comprobar un resultado en tu navegador» lleva a `/verify` de una pregunta LIVE resuelta si existe.

## Entender de un vistazo (4 dic, ADR-048; la portada y el Historial vacío cambiaron en ADR-049, abajo)

- **Portada:** titular «Pronósticos antes. Pruebas después.», un subtítulo con dos preguntas concretas (dólar y lluvia en Piura) y una tira de tres pasos: Pronosticas, Queda sellado, Se comprueba. Los textos viven en `src/lib/welcome.ts`.
- **Destacadas:** primero una pregunta por cada tema cotidiano, en este orden: dólar (`fx_daily`), lluvia (`precipitation`) y El Niño (`enso`); dentro del tema, la de alta relevancia que cierra antes y, si no hay, la que cierra antes. Si faltan temas se completa con preguntas de alta relevancia, una por subcategoría mientras haya variedad. Siguen exigiendo LIVE, abierta y 24 h o más por delante.
- **Compartir un enlace:** la descripción (`src/lib/share.ts`) define el producto sin país, dominio ni herramientas, y `src/app/opengraph-image.tsx` genera la vista previa con texto fijo, sin cifras.
- **Historial vacío:** cuando no hay perfiles LIVE, la pantalla lo dice y enlaza a los ejemplos DEMO etiquetados.

## Elegir antes que leer (4 dic, ADR-049)

- **Portada:** título «¿Qué va a pasar?», acceso «Cómo funciona», franja de confianza y las preguntas. Bajo «Destacadas», dos enlaces: un caso resuelto (con «(DEMO)» si lo es) y su comprobación. Sin subtítulo, tira de pasos, conteo de cabecera ni bloque «Primeros pasos».
- **Proponer:** cinco temas (dólar, lluvia en Piura, precios, tasa de interés, El Niño) y «Otro tema». Con botones se elige plazo, nivel de lluvia, para qué sirve y desde qué probabilidad se actuaría; la pregunta se muestra armada y el texto se puede ajustar. Las plantillas (`src/lib/proposal-templates.ts`) no traen cifras de mercado; un test valida todas las combinaciones contra el esquema de la propuesta.
- **Guía:** tres pasos, temas con sus abiertas y fuentes calculados de las preguntas LIVE (`src/lib/guide-topics.ts`), detalles plegados y verificación.
- **Historial:** sin perfiles LIVE y sin pestaña elegida, muestra los DEMO con aviso y etiqueta; `?modo=LIVE` enseña el vacío real.


## Actividad reciente (4 dic, ADR-051)

En la vista por defecto de la portada, justo antes de los filtros, una lista de los últimos 5 eventos: pronósticos sellados y pagos confirmados (patrocinio o agradecimiento). Cada fila dice quién (dirección corta), qué hizo, en qué pregunta, hace cuánto y lleva un enlace a la transacción en stellar.expert.

- **Solo lo indexado.** Sale de `forecasts` (hora del ledger) y de `payments` con estado `confirmed` (hora de confirmación), unidas a la pregunta para el título y el modo. Un pago `prepared`, `submitted` o `failed` no aparece. Nunca se lee `thesis_payloads` ni se muestra una tesis.
- **Nada inventado.** Sin eventos, la sección no se pinta; no se rellena con ejemplos. Las preguntas DEMO llevan su etiqueta (el título ya empieza por «DEMO:»).
- **Sin promesas.** El texto es «selló un pronóstico», «respaldó una pregunta con 10 XLM», «agradeció un pronóstico con 1 USDC»; una prueba prohíbe «ganar», «premio», «cuota» y «rendimiento». Debajo, la nota de que son pagos de prueba de monto fijo que no dependen del resultado.
- **Si falla, el Radar sigue.** La lectura va aparte; un error devuelve la lista vacía.
- **Código:** modelo puro en `src/lib/activity.ts`, lectura en `src/server/activity.ts`, vista en `src/components/radar/recent-activity.tsx`; pruebas en `tests/unit/activity.test.ts`.

## Tarjeta nueva (4 dic, ADR-052; reemplaza la presentación de ADR-039)

Tema en una píldora con el color de su categoría y plazo arriba (resaltado si faltan menos de 24 h; la fecha exacta queda en `title`), la pregunta sola en el centro y abajo el estado con una acción: «Pronosticar», «Ver» o «Ver prueba». Una resuelta enseña el resultado en grande. Sin borde lateral, franja gris ni etiqueta LIVE (la sección ya lo dice); **DEMO** sigue visible antes del título. Toda la tarjeta sigue siendo un único enlace. Una pregunta cerrada sin pronósticos ya no invita a pronosticar.

## Portada de app: acciones, carrusel y lista densa (5 dic, ADR-056 y ADR-057)

Orden en el teléfono: «¿Qué va a pasar?» y franja de confianza → **acciones rápidas** lado a lado (`src/components/radar/market-doors.tsx`, textos en `src/lib/market.ts`): «Hacer un pick · Pronostica y suma reputación» (a `#preguntas`) y «Pedir un pick · Propón la pregunta de tu decisión» (a `/proponer`), con el recorrido «1 Se pide · 2 Se sella · 3 Se revela · 4 Se resuelve» en una fila → **Destacadas** en carrusel horizontal (`RadarCard`) → **Preguntas**: búsqueda, estado segmentado (Abiertas, Por resolver, Resueltas), temas como chips deslizables y, con un tema elegido, sus eventos en una segunda fila → lista de filas `QuestionRow` (6 a la vista y «Ver N más») → ejemplos DEMO plegados → «¿Funciona de verdad?» y los dos últimos eventos de actividad.

En escritorio (`lg`): navegación lateral fija a la izquierda, contenido en el centro y, a la derecha, una columna pegajosa de 280 px con «¿Funciona de verdad?» y cuatro eventos de actividad. Ningún texto habla de comprar, vender ni ganar dinero (`tests/unit/market.test.ts`).

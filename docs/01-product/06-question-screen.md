# Pantalla Decision Forecast

**Estado:** P0; detalle ordenado por tarea (ADR-045) · **Versión:** 1.8 · **Fecha:** 2026-12-05

Detalle de arriba a abajo: título, categoría, país y estado; antes del cierre "N tesis selladas de M makers" y cuenta regresiva al revelado, después consenso + mediana humana + n + hora de corte; ancla histórica; gráfico de la serie oficial hasta el último dato publicado; brief de evidencia; quién la propuso (`requester`) y umbral de referencia; por qué importa (humano/económico), decisión potencial, regla de resolución expandible, tesis con autor, tipo, versión, hora y estado (selladas sin contenido antes del cierre; reveladas con probabilidad, factores, evidencia y señal de cambio después), formulario de tesis, simulador de decisión, resultado y pruebas. Mostrar fuente de resolución exacta e independiente de fuentes predictivas.

Columna derecha: tarjeta sticky en escritorio con forecast y plazo; debajo umbral de decisión. En móvil todo secuencial. El control de probabilidad acepta número y slider sincronizados; convertir a bps por validación, no por parse ambiguo. Formulario de tesis: probabilidad, ancla (prellenada con la de praev, editable), hasta 3 factores con dirección ↑/↓ (sugeridos por subcategoría o libres), evidencia (IDs del brief o URL HTTPS), "qué me haría cambiar de opinión" y nota opcional; contador de completitud. Texto de consentimiento “Tu tesis quedará sellada hasta el cierre; luego será pública junto a tu dirección en Stellar”. Tras confirmar, botón para descargar el recibo de sellado. Confirmación muestra contrato y red. Para P0 no gráficos de evolución si hay un solo punto; con varias versiones usar datos reales.

Estados: `OPEN` botón activo; `CLOSED` solo lectura; `RESOLVED` muestra outcome/Brier; `INVALID` explica motivo y no puntúa; pendiente RPC no declara éxito. Evidencia no disponible se indica. El simulador conserva el snapshot observado aunque cambie consenso. Aceptación: no hay botón de compra ni apuesta; los enlaces a pruebas son navegables.

## Implementación (1 dic)

Ruta `/q/[id]` (`src/app/q/[id]/page.tsx`), con los mismos datos que la API pública (`getQuestionApi` y `listForecastsApi`), así que nada se muestra antes del cierre que la API no devuelva.

- **Orden** (una columna de 430 px): volver al Radar; etiquetas (DEMO/LIVE, estado, categoría y país); título; cierre con cuenta atrás; tres celdas — ancla (con su método y muestra, «no es un pronóstico»), tesis selladas (antes del cierre) o consenso con mediana y mediana humana (después) y umbral —; resultado si la pregunta es terminal; por qué importa y decisión; fuente y regla completa expandible; lista de tesis; formulario; prueba (contrato, tx de creación, `Verificar en tu navegador`, `specHash`).
- **Lista de tesis:** antes del cierre solo compromiso, versión, hora y enlace a la tx; después, probabilidad, factores y «cambiaría si…»; un compromiso sin su tesis aparece como «sin tesis revelada todavía», no se oculta.
- **Formulario** (`thesis-form.tsx`, lógica pura en `src/lib/thesis-form.ts`): probabilidad con número y slider sincronizados (porcentaje con un decimal convertido a bps por validación estricta), ancla prellenada y editable, hasta 3 factores con ↑/↓, evidencia HTTPS opcional, «qué te haría cambiar de opinión» (obligatoria), nota, contador de completitud y el texto de consentimiento. Estados: idle → preparing → signing → submitting → confirming → confirmed/failed. Un rechazo de la wallet conserva el borrador; `NOT_FOUND` de la red es pendiente (sondeo 1, 2, 4, 5 s hasta ~45 s); sin confirmación no se pide repetir. Al confirmar: enlace a la tx y **descarga del recibo** (`praev.receipt.v1` con la tesis y su sal), más copia local.
- **Wallet:** Stellar Wallets Kit 2.8.0 cargado bajo demanda (Varial/Freighter, xBull, Albedo, Lobstr, Hana, Rabet) con red Testnet; si la wallet informa otra red se rechaza.
- **Pendiente de verificar a mano:** firma real con una extensión de wallet instalada (en el navegador sin interfaz se comprobó que el modal de wallets abre y que el servidor firma y confirma con `wallet:sim`), zoom 200 % y lector de pantalla.

**Gráfico de la serie (1 dic, HU-28):** `SeriesChart` dibuja los últimos valores que publicó la fuente (línea para el tipo de cambio sin los `n.d.`; barras de lluvia diaria solo con días de 24 horas publicadas) con la línea punteada del umbral, un texto alternativo con el resumen y la tabla equivalente expandible. Sale de la evidencia ya guardada (sin red) y no se muestra en DEMO.

**Simulador de decisión (1 dic):** después de la lista de tesis, con coste de actuar y pérdida evitable ficticios, el umbral p*, la probabilidad usada y su fuente, y el guardado del snapshot con su revisión al resolverse. Ver [07-exposure](../04-domain/07-exposure.md) y [08-decision-register](../04-domain/08-decision-register.md).

**Guía para participar (1 dic, ADR-037):** la cabecera lleva la etiqueta de tema con color (`CategoryTag`) y, con la pregunta abierta, el botón «Participar: sellar mi tesis», que baja a `#tu-tesis`. El formulario abre con «1 Conecta · 2 Completa · 3 Firma» y un aviso para conectar la wallet; los títulos de sección dejan margen bajo la cabecera fija al saltar a un ancla. En escritorio el detalle se limita a un ancho de lectura (`max-w-3xl`).

## Pestañas y menos texto (2 dic, ADR-038)

Sustituye el orden de una sola columna larga. Arriba, siempre: volver al Radar, etiquetas (tema con color, LIVE/DEMO, estado, país), título (sin los segundos «:00» de las fechas, solo al mostrar: `displayTitle` en `src/lib/radar.ts`; lo sellado no cambia), cierre y tres celdas con pistas de pocas palabras (Ancla «Punto de partida», Selladas «Se revela al cierre», Umbral con su unidad). El resultado (`ResolutionBlock`) queda sobre las pestañas cuando existe.

| Pestaña | Contenido |
|---|---|
| **Tesis** (con el conteo) | formulario si está abierta, más la lista de tesis selladas o reveladas |
| **Datos** | serie oficial con el umbral, brief de la IA, fuente, método del ancla y la regla completa plegada |
| **Decisión** | por qué importa y el simulador |
| **Prueba** | contrato, tx de creación, verificador y `specHash` |

`PageTabs` (`src/components/ui/tabs.tsx`, Radix) mantiene todos los paneles montados y oculta los inactivos, así que lo escrito en el formulario se conserva al cambiar de pestaña; la lista de pestañas se pega bajo la cabecera. `#tu-tesis` sigue llevando al formulario porque Tesis es la pestaña inicial. El botón «Participar» ya no hace falta y se quitó.

**Formulario:** visibles probabilidad (número y slider), factores y «qué te haría cambiar de opinión»; en «Más detalles · opcional» (plegado) van ancla, evidencia y nota. Sin wallet, una fila «Conecta tu wallet para firmar»; con wallet pero sin XLM, una fila «Pedir XLM» que lo hace sin salir de la página. Una sola línea legal («se sella hasta el cierre… no se mueve dinero»). En una DEMO, una línea «Pregunta DEMO · no cuenta en rankings reales».

## La pregunta destaca y la tesis va por fases (2 dic, ADR-039)

**Encabezado:** una tarjeta con borde lateral del color del tema, un icono de evento en un recuadro del mismo tono (`EventIcon`, `src/components/ui/event-icon.tsx`; el icono sale del tema —lluvia, tipo de cambio, inflación— y, si no hay, de la categoría), las etiquetas (tema, LIVE/DEMO, estado), el país, el título grande y el cierre. El icono es decorativo: la etiqueta de al lado ya nombra el tema.

**Formulario por fases** (`FORM_STEPS` y `stepMissing` en `src/lib/thesis-form.ts`):

| Fase | Pide | Avanza si |
|---|---|---|
| 1. Estimación | probabilidad (número, slider y valores rápidos 10/25/50/75/90) | la probabilidad es válida |
| 2. Razones | hasta 3 factores y «qué te haría cambiar de opinión» | hay un factor y la señal de cambio |
| 3. Revisa y firma | resumen con «Editar», «Más detalles · opcional» (ancla, evidencia, nota), wallet y fondos | se firma |

Un indicador de tres fases deja volver a las anteriores y solo permite ir a una posterior si lo anterior está completo. Cada cambio de fase mueve el foco al título de la fase. Enter avanza (o firma en la última). Los valores viven en un solo estado: ir y volver no borra nada. **La wallet se pide en la última fase**: quien ya la tiene conectada no ve nada extra; quien no, la conecta ahí mismo. Lo que se sella y su validación no cambian.

## Lectura guiada en cada sección (4 dic, ADR-045)

- El enlace superior dice «Volver a preguntas». La cabecera conserva tema, LIVE/DEMO, estado, país, pregunta y cierre.
- Las tres referencias se presentan como **Referencia**, **Pronósticos** o **Consenso**, y **Límite**. Cada término técnico conserva una explicación junto al control.
- Si hay resultado, aparece antes de las pestañas. La acción principal lleva a **Comprobar el resultado**; hash, transacción y JSON quedan en «Ver registro técnico».
- Las pestañas se llaman **Pronosticar / Pronósticos**, **Evidencia**, **Decisión** y **Verificar**. El formulario empieza con la probabilidad y presenta razones y firma en orden.
- La evidencia, la regla completa y los datos técnicos permanecen accesibles, pero se pliegan cuando no hacen falta para la tarea actual.

## Estimar con claridad (4 dic, ADR-053)

El paso 1 del formulario usa `probability-picker.tsx`: número grande editable con botones −/+ de un punto, el nombre de la banda debajo (`src/lib/probability.ts`: casi imposible ≤ 5 %, muy improbable ≤ 20 %, improbable ≤ 40 %, parejo ≤ 60 %, probable ≤ 80 %, muy probable ≤ 95 %, casi seguro), una barra SÍ/NO proporcional, el deslizador (pulgar de 28 px), cinco atajos con nombre (10 muy bajo, 25 bajo, 50/50, 75 alto, 90 muy alto) y una línea de calibración: «Si dices esto en 10 preguntas parecidas, debería ocurrir en unas N». El texto sigue siendo la fuente de verdad y la validación a bps no cambia. Las frases no hablan de ganar, premio ni dinero (lo comprueba `tests/unit/probability.test.ts`).

## Pick con menos ruido (5 dic, ADR-055)

- **Pregunta abierta:** cabecera sin la etiqueta «Abierta» (la cuenta regresiva ya lo dice) y con el país en la línea del cierre; debajo, una línea `FactLine` («Referencia 50,0 % ? · Límite 6 °C ?») en lugar de las tres celdas. El conteo de pronósticos va en la pestaña. Cerrada o resuelta, vuelve la rejilla con consenso.
- **Formulario:** sin indicador de pasos en pestañas; arriba de cada paso, «Paso N de 3 · Probabilidad/Razones/Revisar» y una barra de tres segmentos. Volver: «Anterior» o «Editar» en el resumen.
- **Probabilidad:** número grande con −/+, «Banda · de que sea SÍ», deslizador con NO y SÍ en los extremos, atajos 10/25/50/75/90 en una línea (su nombre queda para lectores de pantalla) y la línea de calibración. Se quita la barra SÍ/NO aparte.
- **Lista vacía:** «Aún no hay pronósticos. Todos quedan ocultos hasta el cierre…» en una línea.
- **Pagos:** «Respaldar la pregunta» plegado en la pestaña Decisión, con el precio de `priceLabel`; dentro del desplegable el botón no repite el título (`PayButton bare`). No hay compra de picks (ADR-047).


# Guion de demo ≤3 minutos

**Estado:** P0; recorrido de demostración alineado con la interfaz móvil (ADR-045) · **Versión:** 1.5 · **Fecha:** 2026-12-04

0:00–0:25 Problema: quien tiene que decidir recibe muchos pronósticos y no sabe a quién creerle; quien sabe anticipar no tiene cómo demostrarlo. "Una API dice qué pasó; una IA da un número; praev registra quién anticipa bien y por qué." Mostrar el Radar LIVE/DEMO, sin afirmar clientes ni impacto medido.

0:25–0:50 Taker y pregunta: una propuesta de taker firmada (importador que paga en dólares) y la pregunta publicada de tipo de cambio: regla, fuente oficial, cierre, umbral de referencia y prueba `create`. Si una fuente no está validada, mostrar el borrador explícito.

0:50–1:30 Maker: el ancla histórica, el gráfico de la serie y el brief de IA (sin probabilidad); armar la tesis (probabilidad, factores, evidencia, qué me haría cambiar de opinión), firmar con la wallet testnet, ver el receipt confirmado y descargar el recibo de sellado. Mostrar que antes del cierre solo se ve "N tesis selladas". Si la red tarda, usar una captura real previa y declararlo; no editar el video para fingir SUCCESS.

1:30–2:00 Cierre y decisión: en una pregunta ya cerrada, tesis reveladas, consenso y mediana humana frente al rival de IA; el taker compara con su umbral y registra su decisión en el Decision Register (montos ficticios). No dar recomendación operativa real.

2:00–2:40 Resolución y perfil: una pregunta LIVE de tipo de cambio ya resuelta con la fuente oficial (manifest, hash, tx) y el perfil de un maker: Brier, skill frente al ancla, acierto, frente a la IA y P&L de decisión hipotético, con su n y la etiqueta "Provisional" si n < 20. El verificador recalcula el compromiso de una tesis. No presentar el DEMO como dato oficial.

2:40–2:55 Cierre: "praev, anticipa lo que importa: personas reales sellan lo que creen antes de que pase, y cualquiera puede verificar quién acertó". Enlace al repo y al contrato. Grabar en ≤ 3 min, audio entendible, texto legible. No afirmar resultado del concurso.

## Plan de grabación con lo que existe hoy (1 dic)

Rutas reales para grabar (todas en https://praev.vercel.app, con el onboarding ya descartado y la wallet en Testnet):

| Tiempo | Qué mostrar | Dónde |
|---|---|---|
| 0:00–0:25 | Problema y Radar con tarjetas LIVE y DEMO; la cifra de abiertas, los mosaicos y la etiqueta DEMO | `/` |
| 0:25–0:50 | Una propuesta de taker firmada con la wallet (sin montos) y la pregunta ya publicada de tipo de cambio con su regla, fuente BCRP, cierre y ancla | `/proponer`, luego `/q/<pregunta LIVE de tipo de cambio>` |
| 0:50–1:30 | Detalle de una pregunta abierta: ancla, regla, brief de la IA (si ya hay clave), formulario, firma con la wallet, recibo descargado; mostrar que antes del cierre solo dice «N tesis selladas» | `/q/b19250ae-4ef0-462a-8f1f-80df85b31156` (DEMO abierta hasta el 2 dic 16:31 PET) o una LIVE abierta |
| 1:30–2:00 | Una pregunta ya cerrada: tesis reveladas, consenso y mediana humana frente al rival; el simulador de decisión con montos ficticios y «revisa la alternativa» | `/q/ebbc4982-f6a8-4d82-9caf-97a41ef44fae` |
| 2:00–2:40 | Resultado, evidencia y `evidence_hash`; el perfil con Brier 0,090 y 0,160 y «Provisional»; **Verificar**: todos los chequeos en verde, incluidos los bytes de la fuente | `/makers?modo=DEMO`, `/verify/ebbc4982-f6a8-4d82-9caf-97a41ef44fae` |
| 2:40–2:55 | Cierre con el repo y el contrato `CD6NNKKS…KY5X` en el explorador | README y explorador |

Antes de grabar: correr `npm run ops:daily` para tener preguntas LIVE al día; la resolución LIVE ya existe (lluvia en Chulucanas del 2 dic, `/verify/f5e1622e-54fa-4594-be03-528f5d5987b1`, todo «Correcto»): úsala en 2:00–2:40 para mostrar la verificación con datos reales, y di que no tenía tesis selladas (por eso el puntaje se muestra con la DEMO). Dilo así, sin presentarla como un pronóstico acertado. Si la red tarda en la firma, grabar la espera real; no editar para fingir SUCCESS. Declarar siempre que las cuentas de los DEMO son técnicas y que no hay dinero en juego.

## Recorrido móvil centrado en valor (4 dic, ADR-045)

El primer minuto muestra qué hace el producto y cómo comprobarlo, sin pedir una wallet. Los datos del caso se eligen desde lo que realmente carga el Radar; conserva visible LIVE o DEMO durante toda la explicación.

| Tiempo | Acción en la interfaz | Qué explicar |
|---|---|---|
| 0:00–0:15 | Portada y **Explorar preguntas** | «Personas y sistemas de IA pronostican antes del cierre; después se comprueba el resultado y el registro». |
| 0:15–0:35 | Radar y enlace **Ver un caso resuelto** (si aparece) | Se puede leer sin wallet. Aclara si el caso es LIVE o DEMO antes de abrirlo. |
| 0:35–1:05 | Resultado y **Comprobar el resultado** | Enseña fuente y verificador. Que el registro coincida no demuestra que un pronóstico fuera correcto. |
| 1:05–1:45 | Pregunta abierta → pestaña **Pronosticar** | Probabilidad, razones y revisión/firma. La wallet se conecta en la última fase; firma real en Testnet y sin dinero. Si se usa DEMO, dilo explícitamente. |
| 1:45–2:05 | Pestaña **Decisión** | Simulación con montos de ejemplo guardada solo en ese navegador; no es una recomendación ni un ahorro medido. |
| 2:05–2:35 | **Historial** → perfil | Compara los casos y el error de pronóstico. Explica la muestra y mantén separado LIVE de DEMO. |
| 2:35–2:55 | Cierre con **Guía** y repositorio | La regla, la fuente y el registro se pueden revisar públicamente. No afirmes precisión superior ni impacto medido. |

Si el Radar no carga un caso resuelto o una pregunta abierta, no sustituyas el vacío con una captura o dato inventado: muestra el estado de la interfaz y explica que ese paso requiere datos publicados. Si la firma demora, enseña la espera real y no declares confirmación hasta verificarla.

## Mensaje de venta y cómo decir lo del oráculo (2 dic)

Dilo con estas ideas, en este orden y sin inflar nada:

1. **El hueco.** Hay decisiones reales (quien paga en dólares, quien siembra en Piura) que dependen de eventos con datos oficiales públicos, pero nadie deja registrado *quién anticipó bien y con qué razones*. Y para muchos eventos locales no existe un mercado ni un oráculo en cadena que los resuelva.
2. **Qué hace praev.** No hace falta un mercado ni dinero: la **fuente oficial se pacta antes** (BCRP, SENAMHI), cada persona **sella su tesis** en Stellar antes del cierre, se revela al cerrar y cualquiera puede **verificar** quién dijo qué, cuándo y cómo se resolvió.
3. **El oráculo, con franqueza.** Hoy lo hace un resolvedor explícito: calcula la regla sobre la fuente oficial, guarda los **bytes exactos** de la respuesta, ancla su hash en la cadena y el verificador los vuelve a bajar y recalcula. La confianza se ve y se audita; un dato que falta nunca se convierte en NO. Un comité de resolución y las disputas son el siguiente paso, no algo que ya existe.
4. **Hacia dónde va** (una frase, sin cifras): con un historial verificable se puede ofrecer verificación y calificación de pronosticadores, y probabilidades con su origen. No se afirman clientes, ingresos ni impacto medido.

**Verifica antes de decirlo:** que los mercados de predicción actuales no cubren estos eventos locales es una afirmación que no se ha comprobado aquí; si la dices, que sea como «por lo que hemos visto» o déjala fuera. **No digas** que praev «ganó» ni que hay personas reales usando el perfil si todas las tesis siguen siendo de cuentas técnicas.

## Lista para grabar y entregar

- [ ] El video enseña el flujo en este orden: Radar → una pregunta (la tarjeta con su icono) → **tesis en tres fases** (estimación, razones, firma con la wallet) → recibo → una pregunta cerrada con tesis reveladas → resultado y `evidence_hash` → perfil con «Frente al consenso/IA» → Verificar.
- [ ] Si ya resolvió una pregunta LIVE (la de lluvia del 2 dic resuelve el 3 dic), úsala en 2:00–2:40 y di cuál es DEMO y cuál LIVE.
- [ ] La wallet está en Testnet, con XLM, y probada **antes** de grabar. Si la red tarda, graba la espera real.
- [ ] Texto legible a 1080p, audio claro, ≤ 3 min.
- [ ] El enlace del video abre **sin sesión iniciada** (probado en una ventana privada).
- [ ] Repo público, README con IDs testnet, declaración de uso de IA y limitaciones.
- [ ] Entrega **única** en APEX y recepción confirmada (captura).

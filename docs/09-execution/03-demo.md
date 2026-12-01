# Guion de demo ≤3 minutos

**Estado:** P0 propuesta · **Versión:** 1.3 · **Fecha:** 2026-12-01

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

Antes de grabar: correr `npm run ops:daily` para tener preguntas LIVE al día; si ya hay una resolución LIVE (desde el 3 dic), sustituirla por la DEMO en 2:00–2:40 y decir cuál es cuál. Si la red tarda en la firma, grabar la espera real; no editar para fingir SUCCESS. Declarar siempre que las cuentas de los DEMO son técnicas y que no hay dinero en juego.

# Pantallas Makers, perfil del maker y verificador

**Estado:** P0; historial legible sin ocultar las métricas (ADR-045) · **Versión:** 1.4 · **Fecha:** 2026-12-04

Makers: tabla `autor`, `tipo declarado` (humano / IA), `categoría`, `horizonte`, `n`, `Brier`, `skill frente al ancla`, `acierto` y etiqueta de suficiencia.

Perfil `/makers/[address]` (ADR-029), al estilo de un historial de trader: cabecera con n, Brier, skill frente al ancla, tasa de acierto, frente al consenso, frente a la IA y P&L de decisión hipotético (con la etiqueta "hipotético, no es un ahorro medido"); filtros por categoría y horizonte; calibración solo con n ≥ 20; historial de tesis resueltas con probabilidad, ancla, factores, outcome, Brier y enlace a la tx en Stellar Expert. Separar LIVE y DEMO por defecto; si n=0 mostrar “Sin historial”; si n<20 “Provisional”, sin ranking de élite. Ordenar por Brier solo dentro de cohortes comparables y muestras suficientes; P0 puede listar alfabéticamente.

Verificador `/verify/[id]`: descargar especificación canónica, evidencia, forecast y referencias; recalcular hash local; consultar contrato/estado o transacción; distinguir coincidencia de hash, firma/ledger y verdad de fuente. Verde solo para comprobación completada; desconocido si RPC no tiene historial, mismatch si bytes difieren. No certificar “humano único” ni “IA correcta”.

Criterio: un tercero sin cuenta puede descargar payload y verificar hash/tx; si fixture, etiqueta persistente. La fuente original puede no estar accesible: indicar límite y preservar copia autorizada.

## Implementación (1 dic)

`/makers` (LIVE por defecto, DEMO con `?modo=DEMO`): n, Brier, skill, acierto y «Provisional», orden alfabético (sin ranking con n < 20). `/makers/[address]`: métricas por modo, acierto y el historial de tesis con enlace a la tx; una tesis aún no puntuada no muestra su probabilidad. API: `GET /makers` y `GET /makers/{address}`. El verificador está descrito en [06-onchain-proof](../06-stellar/06-onchain-proof.md).

## Perfil completo: pares, calibración y filtro (2 dic, ADR-029)

Cada cohorte (LIVE o DEMO) del perfil añade, además de n, Brier, skill y acierto:

- **Frente al consenso:** el Brier del maker menos el de la **mediana de los demás humanos** sobre las *mismas* preguntas (`versusPeers` en `src/domain/reputation/metrics.ts`). Positivo = mejor que ellos. Se muestra «N/D» si no hay otros humanos en sus preguntas; un maker nunca se compara consigo mismo y LIVE no se mezcla con DEMO.
- **Frente a la IA:** lo mismo contra la tesis del agente. «N/D» si la IA aún no selló en esas preguntas, y «Este maker es la IA» en el perfil del agente.
- **Calibración:** cinco tramos de 20 puntos (lo que dijo, cuántas veces pasó SÍ y cuántas tesis), **solo desde 20 preguntas**; antes dice que se mostrará desde ese n.
- **P&L de decisión:** **no disponible en el servidor**. Sale del Decision Register, que vive en el navegador del taker y no se sube; el perfil lo declara como «N/D · hipotético; lo calcula cada taker en su navegador» en vez de inventar una cifra.
- **Filtro por tema:** `?categoria=` en la página y `?category=` en la API, para estadísticas y pares. El filtro por horizonte queda fuera del MVP (no hay una definición de horizonte comparable con tan pocas preguntas).

Pruebas: `tests/unit/reputation.test.ts` (pares, calibración con su mínimo) y `makers-api.test.ts` (campos nuevos y filtro).

## Historial de pronosticadores y detalle progresivo (4 dic, ADR-045)

- La ruta pública se titula **Historial de pronósticos**; LIVE aparece como «reales» y DEMO como «ejemplos», con la separación y las etiquetas de modo intactas.
- La lista prioriza tres datos: casos resueltos, error Brier (con explicación disponible al tocar «?») y aciertos. La muestra, Brier y la etiqueta provisional se explican en «Cómo leer estas métricas».
- El perfil muestra primero casos, error, mejora frente a la referencia y aciertos. Las comparaciones con humanos/IA y la calibración se abren a pedido.
- La dirección completa queda plegada. Se mantienen historial, modo, filtro por categoría y enlace a la transacción pública.
- El P&L de decisión sigue marcado como no disponible en el perfil porque cada persona guarda su simulación en su navegador.

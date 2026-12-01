# Consensus Engine y ancla histórica

**Estado:** P0 · **Versión:** 2.2 · **Fecha:** 2026-12-01

**Cuándo existe el consenso.** Como las tesis están selladas (ADR-026), el consenso se calcula **desde el cierre**. Antes del cierre la pregunta muestra cuántas tesis selladas hay y de cuántos makers distintos, nunca un número de probabilidad. El cierre es la fecha en que el taker tiene que decidir (`closesAt ≤ observationStart`), así que recibe el consenso a tiempo y antes de que ocurra el evento.

**Mediana.** Mediana de las últimas versiones reveladas y válidas por address elegible (ver [04-forecast](04-forecast.md)), en una pregunta y un modo. Excluir resolver, ancla, `unrevealed` e `invalid`. El agente rival entra en la mediana con su etiqueta, y además se muestra la **mediana humana** por separado. Ordenar enteros. n impar: elemento central; n par: promedio de los dos centrales redondeado a bps, empate .5 hacia arriba. n=0: `null`, no inventar 50 %. Mostrar n y la hora de corte. No interpretar la mediana como calibrada sin evaluación.

**Ancla histórica (baseline).** Para cada pregunta LIVE se fija, **antes del cierre**, la frecuencia histórica con la que se habría cumplido la regla, calculada con la misma fuente oficial:

| Subcategoría | Método `anchor.v1` |
|---|---|
| `fx_daily` | De los últimos 250 días hábiles publicados, fracción en que el valor a `h` días hábiles superó al valor del día base en al menos la variación que exige el umbral (`h` = días hábiles entre el último dato publicado y la fecha observada) |
| `precipitation` | Fracción de ventanas de la misma duración en el historial disponible de la estación que superaron el umbral; si hay menos de 30 ventanas, ancla de control 5000 bps etiquetada "control" |

Se guarda en `baselines` con `method`, `probability_bps`, `sample_size`, `fixed_at` y evidencia de los datos usados. La UI la ofrece al maker como punto de partida y el perfil compara contra ella (ADR-029). Nunca se calcula ni se ajusta después del cierre. En DEMO se usa el control 5000 bps.

Ejemplo DEMO: A=7000, rival IA B=6000 → mediana 6500; si A actualiza a 8000 antes del cierre → 7000. Si la última versión de A queda `unrevealed`, la mediana es solo B.

P1: ponderación por historial con shrinkage y validación fuera de muestra, diversidad y errores correlacionados. No asignar peso reputacional con n pequeño ni vender el consenso como mejor que un mercado.

## Implementación de `anchor.v1` para `fx_daily` (1 dic, HU-46)

`src/domain/questions/anchor.ts` (puro) y `src/server/questions/anchor.ts`. `question:create` calcula el ancla **antes** de publicar con el historial del BCRP (400 días, últimos 250 valores publicados) y la guarda en `baselines` con su método, muestra y la evidencia (`evidence`, `purpose='forecast'`); si la fuente cae, no se publica. El horizonte `h` cuenta días hábiles lun–vie entre el último dato publicado y la fecha observada (los feriados no se conocen). Con menos de 30 pares, control de 5000 bps etiquetado `control`. DEMO usa el control. Primeras anclas LIVE (1 dic): 2 dic → 3158 bps (247 pares, h = 3), 3 dic → 2642, 4 dic → 2571. `precipitation` queda pendiente del adaptador LIVE de SENAMHI.

**`precipitation` (1 dic, HU-46).** `anchorPrecipitation`: de las ventanas de la misma duración y alineadas con la de la pregunta en el historial de SENAMHI (150 días pedidos en tramos de 40), fracción que superó el umbral; solo cuentan las ventanas con todas sus horas publicadas (un hueco no es lluvia cero). Con menos de 30 ventanas completas, control de 5000 bps etiquetado. Primera ancla LIVE: Chulucanas, día PET del 2 y 3 dic, umbral 1 mm → 2029 bps sobre 69 ventanas completas (el historial de la API empieza el 23 ago 2026).

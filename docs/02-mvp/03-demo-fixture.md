# Fixture y demostración end-to-end

**Estado:** P0, sintético · **Versión:** 1.3 · **Fecha:** 2026-12-01

El escenario `DEMO` usa un dato sintético de lluvia generado por script después del cierre de la ventana corta. Se indica “Simulación técnica, no observación oficial” en todos los registros. La pregunta se publica realmente en testnet con inicio de ventana futuro y regla `sum_mm > 25`. Ejemplo: abrir ahora, cerrar +15 min (tiempo para correr el agente y que el humano firme), observar durante 120 s, resolver después. La hora se deriva del ledger y no se retrofecha. Para grabar, preparar una instancia anterior ya resuelta y otra abierta; ambas etiquetadas. No usa reloj manipulado en testnet.

Tesis A humana 7000 bps con ancla 5000, un factor `up` y una señal de cambio; tesis B del rival IA 6000 bps si su output es válido (o ejemplo 6000 ficticio explícito); ancla de control 5000 bps, fuera de la mediana. Ambas se sellan antes del cierre: hasta entonces la pantalla solo muestra "2 tesis selladas". Al cierre se revelan y la mediana A/B es 6500. Se prueba además una tesis cuya copia se borra de la DB antes del cierre y se revela con su recibo. `referenceThresholdBps` = 5500, así que el P&L de decisión de A con outcome YES es +4500 frente al ancla. Evidencia fixture `observations=[12,16] mm` en dos intervalos completos: suma 28; outcome YES. Brier A .09, B .16, baseline .25; solo si se usaron esos valores exactos. Escenario decisión: pérdida evitable 20,000 USD, coste 11,000 USD, threshold 55%, pérdida esperada a 65% 13,000 USD. Estos no son datos reales ni estimación de skill.

Separar `mode=DEMO` en contrato, DB, filtros y export. El resultado fixture no prueba verdad externa. Una prueba LIVE adicional verifica que la fuente real se puede leer y especificar; no simular resultado aún desconocido. Repetir fixture con outcome NO, igualdad umbral y dato faltante (invalidación conforme a regla).

## Implementación y ejecución (1 dic, HU-23)

`npm run demo:seed [-- --minutes 15]` crea la pregunta DEMO de lluvia (cierre a +15 min, observación de 120 s, ancla de control 5000), sella en testnet la tesis A (cuenta técnica `demo_maker`, 7000, humana, etiquetada) y la del rival de referencia B (cuenta `agent`, 6000, ficticia y etiquetada) y reconcilia. Se resuelve después con `question:resolve` y el fixture 12 + 16 mm.

**Ejecutado el 1 dic 2026** (pregunta `ebbc4982-f6a8-4d82-9caf-97a41ef44fae`): creación `98939d72…`, tesis `0bdca58e…` y `afd121cb…`, resolución YES `4f15be46…` (evidence_hash `6f2e3143…`). Al cierre el consenso salió 6500 (humano 7000), como predice este documento. Siguen pendientes de este escenario: la tesis revelada desde su recibo tras borrar la copia de la DB, el escenario de decisión y las repeticiones con NO, igualdad y dato faltante en testnet (cubiertos hoy solo por tests de la regla).

## Actividad DEMO de muestra (4 dic, ADR-053)

`npm run demo:activity [-- --questions 6] [--makers 8] [--dry]` crea preguntas DEMO de lluvia que cierran en plazos distintos (1 semana a 4 meses, al azar), crea en el keystore las cuentas técnicas `sim_01…` que falten (Friendbot) y sella en testnet de 3 a 7 pronósticos por pregunta con probabilidades y razones variadas; después reconcilia. Es solo DEMO, nunca toca preguntas LIVE, las notas dicen «DEMO» y no cuentan en rankings reales. Las horas son las reales de cada transacción: la cadena no permite fecharlas antes y praev no las retoca. Lo que se sella hoy se lee mañana como «hace 1 d». `--dry` solo imprime el plan.

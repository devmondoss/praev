# Lean Canvas, hipótesis y contexto

**Estado:** Referencia de negocio, por validar · **Fecha:** 2026-12-04

Estaba al inicio del [README](../../README.md); se movió aquí sin cambiar su contenido (ADR-048) para que el README abra con qué es praev y cómo probarlo. «Tesis» es un pronóstico con sus fundamentos, «maker» quien pronostica y «taker» quien decide. Nada de esto es requisito P0.

## Lean Canvas

| Bloque | Resumen |
|---|---|
| **Problema** | Demasiadas señales y pronósticos, y ninguna forma de saber quién anticipa bien; nadie rinde cuentas de lo que dijo; quien sabe anticipar no tiene cómo demostrarlo; la probabilidad no se conecta con la decisión |
| **Segmentos** | Takers: responsables de decisiones expuestas a riesgos externos (tesorería, importación, operaciones, abastecimiento). Makers: analistas y personas con criterio, con agentes de IA como rivales. Capa pública: comunidades y productores |
| **Propuesta de valor única** | Para el taker: el consenso independiente de quienes más aciertan, con sus razones, a tiempo para decidir. Para el maker: un historial sellado que demuestra su juicio |
| **Solución** | Preguntas con especificación congelada; tesis estructurada y sellada hasta el cierre; resolución con fuente oficial; perfil del maker con métricas tipo trader; propuesta de preguntas y registro de decisiones |
| **Canales** | Capa pública gratuita, preguntas de interés público, torneos y benchmark de agentes, API, pilotos directos |
| **Ingresos** | El taker paga un precio fijo por pregunta, repartido entre makers según su reputación previa (nunca según el resultado); suscripción por workflow de decisión, API y research por encargo. Nunca apuestas |
| **Costos** | Curación y resolución, datos y licencias, inferencia de IA, infraestructura, cumplimiento |
| **Métricas clave** | Makers activos y tesis selladas por pregunta, Brier y skill frente al ancla, preguntas propuestas por takers, decisiones revisadas, conversión de piloto a pago |
| **Ventaja injusta** | El historial acumulado de personas reales: tesis → resolución → métricas, sellado en una red pública y verificable por terceros; cada resolución lo hace más valioso |

### 1. Problema

1. **Ruido sin criterio.** Las organizaciones reciben miles de señales de riesgo externo, pero no saben cuáles importan para *su* decisión ni quién sabe anticiparlas de verdad.
2. **Pronósticos sin rendición de cuentas.** Una plataforma dice "riesgo alto" y meses después nadie comprueba si acertó. Un analista recuerda sus aciertos y un modelo de IA puede explicar con fluidez y aun así estar mal calibrado. Y quien sí sabe anticipar no tiene cómo probarlo: no existe para el juicio lo que el historial auditado es para un trader.
3. **La probabilidad no llega a la decisión.** "Alto / medio / bajo" no dice cuándo actuar, y casi nadie registra qué se decidió con qué probabilidad para aprender después.

**Alternativas actuales**

| Categoría | Ejemplos | Qué les falta |
|---|---|---|
| Risk y supply-chain intelligence | Prewave, Everstream, Interos, Crisis24, Signal AI, Dataminr, Seerist | Conectan señales con exposición, pero no publican resolución ni scoring posterior; sus "likelihood" son rankings relativos, no probabilidades auditables |
| Forecasting estructurado | Metaculus, Good Judgment, Mantic, Cultivate Labs, NERAI | Rigurosos en scoring, pero no giran alrededor de la decisión concreta de una organización |
| Mercados de predicción | Kalshi, Polymarket | Buena referencia de resolución, pero dependen de especulación, liquidez y regulación de apuestas |
| Clima y demanda | ClimateAi, Blue Yonder | Pronostican variables, pero no rinden cuentas pública y verificablemente |
| Lo que se hace hoy | Analistas internos, consultoras, alertas oficiales, intuición | Sin historial medible, sin trazabilidad de la decisión |

### 2. Segmentos de clientes

- **Takers (demanda):** quien tiene que decidir antes de que ocurra algo: un importador que debe pagar en dólares, una tesorería, un responsable de abastecimiento. Traen la pregunta y, más adelante, pagan por ella.
- **Makers (oferta):** analistas, estudiantes, profesionales del sector y cualquier persona con criterio que quiera construir un historial verificable. Compiten con un agente de IA como rival de referencia.
- **Capa pública (beneficiarios):** comunidades y productores expuestos, investigadores y periodistas. Leen sin cuenta y sin pagar.
- **Extensiones, aún no validadas:** ONG, bancos, aseguradoras y gobierno.
- Usuario, comprador y beneficiario pueden ser distintos: una ONG puede financiar una vista territorial que usa una comunidad.

> Lo público financia confianza. Lo empresarial monetiza exposición y decisión.

### 3. Propuesta de valor única

**praev convierte acontecimientos externos relevantes en preguntas verificables, reúne a personas reales que las responden con tesis selladas, mide quién anticipa mejor y entrega ese consenso a quien tiene que decidir.**

Concepto de alto nivel: *la contabilidad de la incertidumbre*. Así como la contabilidad registra qué pasó con el dinero, praev registra qué se creía antes, qué ocurrió y qué se decidió.

### 4. Solución

| Problema | Capacidad de praev |
|---|---|
| Ruido sin criterio | **Preguntas con relevancia:** solo entran preguntas con beneficiario, consecuencia, decisión posible antes del resultado, fuente verificable y fecha. Un taker puede proponerlas; un curador las revisa. La especificación se congela |
| Pronósticos sin fundamento ni rendición de cuentas | **Tesis estructurada y sellada:** probabilidad, ancla histórica, factores, evidencia y qué haría cambiar de opinión. Se sella en Stellar y permanece oculta hasta el cierre, así que nadie copia a nadie. La fuente que ayuda a pronosticar nunca es la que decide la verdad |
| Quien anticipa bien no puede demostrarlo | **Perfil del maker, como el historial de un trader:** Brier, skill frente al ancla, tasa de acierto, calibración, frente al consenso, frente a la IA y P&L de decisión hipotético, por categoría y horizonte, recalculables por cualquiera |
| La probabilidad no llega a la decisión | **Consenso al cierre y Decision Register:** el taker recibe la mediana de tesis independientes antes del evento, la compara con su umbral de acción (p* = C/L) y guarda su decisión para revisarla al resolverse |

**Herramientas para el maker:** gráfico de la serie oficial, ancla histórica calculada por praev y un brief de evidencia generado por IA, igual para todos y sin probabilidad sugerida: la IA informa, no piensa por el maker.

### 5. Canales

- Capa pública gratuita: radar de preguntas, verificador y perfiles de makers como embudo de confianza.
- Preguntas de interés público, con patrocinio divulgado cuando lo haya.
- Torneos por categoría y **praev Bench**: ¿le ganas a la IA? Humanos y modelos medidos por categoría y horizonte.
- API y SDK para distribuir probabilidades con su procedencia.
- Pilotos directos con organizaciones expuestas, primero vía entrevistas de discovery.

### 6. Fuentes de ingreso

- **Pregunta pagada:** el taker paga un precio fijo por pregunta y se reparte entre los makers según la reputación que ya tenían al comprar, nunca según si aciertan esa vez. Así no es una apuesta y el incentivo a acertar sigue intacto: la reputación de hoy es el ingreso de mañana.
- **Suscripción por workflow:** exposición privada, alertas, umbrales, registro de decisiones e integración. Se paga por el contexto y el workflow, nunca por mover un pronóstico.
- **API** de probabilidades con procedencia.
- **Research por encargo** y **preguntas patrocinadas**: *un patrocinador puede financiar una pregunta, nunca su respuesta*. El patrocinio se divulga, la regla se congela y el resolvedor es independiente.
- **praev Bench:** evaluación de agentes de IA.
- Hipótesis de precio de piloto: US$500–2.000 al mes por workflow (según la investigación; por validar con ofertas reales).
- Sin token propio. Todos los pagos son fijos por servicio y no dependen del resultado.

### 7. Estructura de costos

Curación y resolución con revisión humana; acceso, licencias y almacenamiento de fuentes y evidencia; inferencia de modelos de IA; infraestructura (base de datos, RPC, fees de red mínimos); cumplimiento y privacidad para clientes enterprise.

### 8. Métricas clave

| Dimensión | Qué medimos |
|---|---|
| Mercado | Makers activos, tesis selladas por pregunta, % de tesis completas, preguntas propuestas por takers |
| Calidad del pronóstico | Brier, skill frente al ancla (BSS), calibración, humanos frente a la IA, tamaño de muestra |
| Valor de decisión | % de alertas que generan una revisión o decisión, tiempo de anticipación, decisiones revisadas al resolverse |
| Social | Alcance gratuito, consultas antes del evento, % que declara haber cambiado una decisión |
| Comercial | Preguntas solicitadas por clientes, conversión de piloto a pago, retención |

Las pérdidas evitadas solo se reportan con un contrafactual defendible.

### 9. Ventaja injusta

El moat no es el modelo de pronóstico ni el código, y menos el acceso a una API: es el **historial acumulado y verificable de personas reales** pregunta → tesis sellada → identidad → resolución → métricas → decisión. Cualquiera puede llamar a un LLM; nadie puede fabricar retroactivamente un historial sellado. La mayoría de las plataformas se detiene en la resolución. Ese historial, anclado en una red pública, es verificable por terceros sin confiar en praev, y su conexión con decisiones reales es difícil de replicar. Se suma el conocimiento de fuentes oficiales y workflows locales de la región.

## Hipótesis críticas (Build → Measure → Learn)

| # | Hipótesis | Experimento | Se descarta si |
|---|---|---|---|
| H1 | Los decisores prefieren una probabilidad con regla y fuente a una alerta genérica | Comparar ambos formatos con responsables reales | Menos del 30 % prefiere el formato probabilístico |
| H2 | Fuente y regla explícitas aumentan la confianza | Prueba A/B de la misma pregunta con y sin especificación | No hay diferencia significativa |
| H3 | El historial de acierto cambia a quién se le cree | Presentar pronósticos contradictorios con su track record | Los compradores ignoran el historial |
| H4 | Las alertas generan decisiones | Piloto con Decision Register | Menos del 30 % de las alertas produce revisión o decisión |
| H5 | Hay disposición a pagar | 15–20 entrevistas y 3 pilotos con precio | Nadie acepta una propuesta pagada ni firma una LOI |
| H6 | Hay skill real frente al ancla | 100 o más preguntas pre-registradas | El consenso no supera al ancla |
| H7 | Hay makers dispuestos a sellar tesis para construir historial, sin pago inicial | Invitar makers a las preguntas LIVE del MVP | Menos de 5 personas sellan tesis o casi nadie completa los fundamentos |
| H8 | Los humanos con tesis aportan sobre la IA | Comparar consenso humano y rival de IA en las mismas preguntas | El rival de IA iguala o supera al consenso humano de forma sostenida |

**El MVP de esta buildathon valida la base técnica de todas ellas** y da una primera señal de H7 y H8: que el ciclo completo (propuesta → tesis sellada → revelado → decisión → resolución → perfil) funciona y es verificable de punta a punta. No pretende demostrar mercado ni superioridad predictiva.

## Por qué ahora

- Las probabilidades se volvieron un producto de datos: mercados de predicción regulados distribuyen sus probabilidades a instituciones.
- Los agentes de IA ya compiten con pronosticadores humanos en torneos públicos: el pronóstico se vuelve abundante y lo escaso es saber a quién creerle. Nadie audita ese historial de forma neutral.
- Las plataformas de riesgo empiezan a lanzar productos "predictivos" sin rendición de cuentas posterior.
- Los datos meteorológicos oficiales se abren vía estándares como WMO WIS 2.0, que ya tiene nodos en la región.

Estos datos vienen de la investigación de [`research/`](../../research/README.md) y se verifican antes de usarlos en el pitch.

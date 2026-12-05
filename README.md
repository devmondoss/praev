# praev

**Anticipa lo que importa.**
Inteligencia anticipatoria verificable para decisiones expuestas a riesgos externos.

praev convierte acontecimientos con consecuencias humanas o económicas en preguntas de probabilidad que se pueden resolver y auditar. Esos acontecimientos pueden ser un fenómeno climático, una disrupción logística, una veda, un cambio regulatorio o un shock de precios.

Es una plataforma de pronósticos verificables con dos lados. Los **takers** (quienes tienen que decidir) traen la pregunta que les importa. Los **makers**, personas reales que compiten con un agente de IA como rival, responden con una **tesis**: una probabilidad y sus fundamentos (ancla histórica, factores, evidencia y qué les haría cambiar de opinión). praev les da las herramientas para pensar y **sella** cada tesis en Stellar antes del resultado, oculta hasta el cierre para que nadie copie a nadie. Al cierre se revela el consenso, una fuente oficial pactada de antemano resuelve, y cada maker acumula un historial auditable, como el de un trader, que dice a quién creerle y en qué.

> Una API dice qué pasó. Una IA da un número. praev registra **quién anticipa bien, qué cosa y por qué**, y eso no se puede copiar.

- **Qué:** preguntas binarias con regla, fuente y fecha congeladas; tesis selladas hasta el cierre; resolución con evidencia oficial; perfil de cada maker con métricas verificables; registro de decisiones.
- **Para quién:** takers (organizaciones y personas que deciden bajo incertidumbre externa) y makers (analistas y personas con criterio que quieren un historial que demuestre su juicio). Las comunidades afectadas acceden gratis a la capa pública.
- **Cuándo:** antes del evento, mientras todavía hay una ventana para actuar.
- **Desde dónde:** nace en Latinoamérica, pensada para economías productivas expuestas a shocks externos (agro, pesca, minería, logística, agua), con fuentes oficiales como autoridad de resolución.

> La anticipación no debería ser un privilegio. No pronosticamos todo: pronosticamos lo que importa.

> **Sin apuestas.** (1) Nadie pone dinero sobre un resultado. (2) Los pagos de prueba (patrocinar una pregunta, agradecer un pronóstico) tienen precio fijo y no dependen de quién acierte. (3) praev no custodia fondos y todo corre en Stellar Testnet.

**Pruébalo en 2 minutos** (leer y verificar no requiere wallet):

1. Abre [praev.vercel.app](https://praev.vercel.app) y elige una pregunta de «Destacadas».
2. Comprueba un resultado real, sin confiar en nosotros: [`/verify`](https://praev.vercel.app/verify/023c01c3-9a87-4e4d-a7ff-6d72d2dc3e9a) recalcula los hashes en tu navegador y los compara con el contrato (tipo de cambio del BCRP, resuelta con fuente oficial).
3. Mira el contrato en [stellar.expert](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X).
4. Para firmar un pronóstico necesitas una wallet de Stellar en **Testnet** (Freighter, hoy llamada Varial, xBull, LOBSTR…); la app ofrece XLM de prueba si tu cuenta no tiene. La firma con wallet real aún figura como no probada de punta a punta (ver Limitaciones).

**Video demo (≤ 3 min):** pendiente. El titular debe reemplazar esta línea por el enlace público (YouTube no listado, Google Drive o Loom con acceso abierto) antes de entregar.

**Premios y financiación previos:** pendiente de confirmación del titular. Esta línea declara que el proyecto no ha ganado premios de hackatones anteriores ni ha recibido financiación del Stellar Community Fund (SCF) ni Instaward. Si no es cierto, hay que quitarla: las bases descalifican a ganadores previos y a proyectos con SCF o Instaward.

---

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

---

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

---

## Por qué Stellar

La pregunta que guía el diseño es **"¿seguiría existiendo praev sin Stellar?"**. Como SaaS cerrado bastaría una base de datos con firmas. Pero praev promete que **cualquiera puede verificar el historial de un maker sin confiar en praev**, que nadie (ni praev) puede cambiar una tesis después de sellarla, y que ese historial pertenece al maker. Eso exige un registro neutral, público, barato y rápido. Ahí Stellar no es decoración: es la capa de confianza.

### Función por función

| Función | Qué aporta Stellar / Soroban | Cuándo ocurre | Por qué encaja |
|---|---|---|---|
| **Identidad (praev ID)** | Cuenta Stellar como identidad técnica; `require_auth` garantiza que solo el titular firma | Al conectar la wallet y en cada acción de escritura | Nadie puede publicar a nombre de otro; la reputación sigue a la dirección y no a una cuenta en nuestra base de datos |
| **Publicar la pregunta** | `create_question` registra el hash de la especificación, los tiempos estructurados (cierre, ventana de observación, resolución), el resolvedor y el modo LIVE/DEMO | Cuando el curador abre la pregunta | Las reglas quedan congeladas y fechadas antes de que nadie pronostique; el verificador compara la especificación publicada con la cadena |
| **Tesis sellada** | `submit_forecast` guarda solo el **compromiso** de la tesis (hash con sal de probabilidad y fundamentos), con versiones (`seq`) solo hacia adelante | Desde la apertura hasta el cierre | Prueba qué creía cada maker **antes** del resultado sin revelarlo antes del cierre: nadie copia y nadie edita. Con un ledger cada ≈5 s y fees mínimos, actualizar una tesis cuesta casi nada |
| **Cierre y revelado** | El timestamp del ledger es el reloj autoritativo; el contrato rechaza compromisos en `t ≥ closesAt` | Automático, sin keeper | Nadie, ni siquiera praev, puede colar una tesis tarde. Al cierre cada tesis revelada se compara con su compromiso; como el número de compromisos es público, una tesis ocultada se nota |
| **Resolución** | `resolve` exige la firma del resolvedor asignado, solo dentro de su ventana, y guarda resultado + hash de evidencia; el estado terminal es inmutable. El contrato impide que el resolvedor pronostique | Tras la ventana de observación | Separa a quien pronostica de quien decide la verdad y deja constancia pública de qué evidencia se usó |
| **Perfil del maker** | Eventos tipados (`#[contractevent]`) con cada pregunta, compromiso y resolución | Tras cada resolución | Brier, acierto, calibración y P&L de decisión se recalculan off-chain desde registros públicos; no existe una tabla de reputación editable por un administrador |
| **Verificación pública** | RPC y exploradores públicos (Stellar Expert, Stellar Lab) | En cualquier momento, sin cuenta | Un tercero descarga la evidencia, recalcula los hashes y compara con la cadena: coincide, no coincide o no disponible |
| **Rival de IA** | El agente sella su tesis con su propia cuenta; el payload incluye modelo, proveedor, versión del prompt y fecha de corte | Cuando el agente pronostica | Humanos e IA compiten bajo las mismas reglas y el mismo sellado; el historial de un modelo es auditable y una versión nueva no hereda el previo |
| **Pagos (ADR-043)** | Pago clásico en testnet de XLM o USDC de Circle. El servidor arma la tx, la wallet del pagador la firma y Horizon confirma monto, activo, destino y memo. Patrocinio a una cuenta pública, o propina directa a un maker | Al patrocinar una pregunta o agradecer una tesis ya sellada | Precio fijo, sin custodia y sin depender del resultado. El reparto por reputación previa sigue pendiente |
| **Acceso desde Latinoamérica (futuro)** | Anchors y SEP-24 para entrar y salir de moneda local; costos por transacción de fracciones de centavo | Al escalar la capa comercial y los pagos | Hace viable cobrar y pagar montos pequeños en la región sin la fricción de la banca tradicional |

### Lo que Stellar no prueba

Stellar demuestra **integridad, orden y autorización**: quién publicó qué, cuándo, bajo qué regla y con qué evidencia, sin reescritura silenciosa. **No demuestra que el hecho sea verdadero**: un resolvedor podría mentir, y por eso la resolución declara su fuente y su autoridad, y en el futuro tendrá comités y disputas. Tampoco usamos un oráculo de precios como Reflector (SEP-40) como juez: cada pregunta pacta de antemano una fuente oficial concreta (por ejemplo, el tipo de cambio interbancario que publica un banco central para un día), y muchas preguntas (lluvia, vedas, regulación) ni siquiera son precios. Un oráculo on-chain podría sumarse en el futuro como fuente adicional.

### Por qué ahora

- Las probabilidades se volvieron un producto de datos: mercados de predicción regulados distribuyen sus probabilidades a instituciones.
- Los agentes de IA ya compiten con pronosticadores humanos en torneos públicos: el pronóstico se vuelve abundante y lo escaso es saber a quién creerle. Nadie audita ese historial de forma neutral.
- Las plataformas de riesgo empiezan a lanzar productos "predictivos" sin rendición de cuentas posterior.
- Los datos meteorológicos oficiales se abren vía estándares como WMO WIS 2.0, que ya tiene nodos en la región.

Estos datos vienen de la investigación de `research/` y se verifican antes de usarlos en el pitch.

---

## Cómo funciona

```text
 TAKER                    MAKERS (personas + rival IA)            praev / Stellar                 FUENTE OFICIAL
 propone la pregunta ──▶  arman su tesis con ancla, datos  ──▶  sella el compromiso        ──▶  resuelve con la
 (decisión en juego)      y brief de evidencia                   (oculto hasta el cierre)        regla pactada
        ◀──── consenso revelado al cierre ◀──── tesis reveladas ◀────            perfil del maker ◀──── score
```

| Rol | Qué hace |
|---|---|
| Visitante | Lee preguntas, tesis reveladas, perfiles, evidencia y verificador sin cuenta |
| Taker | Propone una pregunta con su contexto de decisión, firmada con su wallet; recibe el consenso al cierre y registra su decisión |
| Maker | Arma su tesis con las herramientas de praev, la sella con su wallet y puede actualizarla hasta el cierre; construye su perfil |
| Rival de IA | Sella su propia tesis con su cuenta, como vara de medir; además genera el brief de evidencia, sin sugerir probabilidades |
| Curador | Revisa las propuestas y publica la pregunta con su especificación |
| Resolvedor | Aplica la regla a la evidencia oficial y firma el resultado |

## Arquitectura

Monolito modular en Next.js. `src/domain` no toca la red ni la base. `src/server` prepara las transacciones, las envía solo si la firma coincide con el hash que calculó, y proyecta los eventos del contrato a PostgreSQL. El navegador firma con la wallet. praev no ve esa clave ni la de las cuentas operativas (esas viven en el keystore de stellar-cli, en la máquina de quien opera).

```mermaid
flowchart LR
  U[Navegador] --> W[Next.js UI y API]
  U --> K[Wallet]
  K --> R[Soroban RPC testnet]
  K --> H[Horizon testnet]
  W --> P[(PostgreSQL)]
  W --> R
  W --> H
  R --> C[Contrato PraevRegistry]
  H --> Pay[Pagos XLM y USDC]
  O[CLI del operador] --> R
  O --> S[Fuentes oficiales]
```

| Capa | Qué guarda |
|---|---|
| Contrato Soroban | Hash de la pregunta, compromiso de la tesis, resultado y hash de la evidencia. No guarda la probabilidad ni fondos |
| Horizon | El pago en sí: XLM o USDC, de la cuenta del usuario a la tesorería o al maker, con un memo que apunta a la pregunta o al maker |
| PostgreSQL | Texto de la pregunta, tesis hasta el cierre, bytes de la fuente, recibos e intents. Los pagos confirmados, con hash y estado, sin saldos custodios |
| Navegador | La firma y, en el taker, el registro de decisión local |

La lectura es pública. La escritura humana se firma. Una transacción se da por confirmada solo después de `SUCCESS` en la red y de comprobar el evento o el pago esperado.

## MVP — Stellar Codember Perú 2026

El MVP demuestra el ciclo completo en Stellar Testnet. El catálogo de producción tenía el 4 dic 2026 **148 preguntas (144 LIVE y 4 DEMO) en las 11 macrocategorías de la [taxonomía](docs/04-domain/12-categories.md)** (economía y finanzas, clima, materias primas y energía, regulación, logística y comercio, peligros naturales, sociedad, agroalimentario, redes y tecnología, pesca y salud), con fuentes oficiales como BCRP, SENAMHI, APN, IGP, ENFEN, SUNAT, MINSA-CDC y NOAA CPC (cifras de la API pública). Solo **5 estaban resueltas** (2 LIVE y 3 DEMO): la resolución la firma un operador con la fuente oficial, y el número exacto a la fecha de entrega se declara en el video y en la evidencia.

Los casos con más historial de fuente son el tipo de cambio diario del BCRP y la lluvia horaria de una estación oficial del SENAMHI, porque responden en vivo y resuelven en 1–3 días.

| Incluido (P0) | Más adelante (P1) |
|---|---|
| Contrato Soroban `PraevRegistry` en testnet con tesis selladas, y pagos de patrocinio y propina en XLM y USDC de Circle (testnet, sin custodia ni pozo) | Reparto de ese pago entre makers según la reputación previa |
| Catálogo LIVE de 11 categorías con fuente oficial, y un escenario DEMO etiquetado | Resolución automática para todas las fuentes (hoy la firma un operador) |
| Tesis estructurada con wallet, recibo de sellado y revelado al cierre | Varios agentes makers |
| Rival de IA y brief de evidencia vía LLM (pipeline y validación construidos; hay una corrida real con `claude-sonnet-5-5` entregada por el operador, ADR-040; la vía automática con OpenRouter sigue sin probarse porque falta la clave) | Consenso ponderado por reputación |
| Perfil del maker con métricas y verificador público | Credencial portable |
| Propuesta de pregunta del taker y Decision Register local | Decisiones en servidor con autenticación |

## Qué no es

- No es un mercado de predicción ni de apuestas, ni Polymarket ni Kalshi: aquí nadie pone dinero sobre el resultado y ningún pago depende de quién acierte.
- No es un agregador de APIs ni un pronóstico de IA: las fuentes solo resuelven y la IA es una herramienta y un rival; el centro es el juicio de personas reales.
- No sustituye las alertas oficiales ni la asesoría profesional: informa decisiones, no las toma.
- No afirma precisión superior ni ahorros medidos. El MVP demuestra que el ciclo es íntegro y verificable.

## Stack

Next.js (App Router) + TypeScript + Tailwind · PostgreSQL (Neon) · Rust/Soroban en Stellar Testnet · `@stellar/stellar-sdk` y Stellar Wallets Kit · OpenRouter para el agente de IA, con salida estructurada validada con Zod · Vitest y `cargo test` · despliegue en Vercel.

Las versiones fijadas están en [docs/03-architecture/01-stack.md](docs/03-architecture/01-stack.md).

## Documentación

Empieza por [AGENTS.md](AGENTS.md), el [scope](docs/02-mvp/01-scope.md), el [plan Scrum](docs/09-execution/06-scrum.md), el [product backlog](docs/09-execution/07-product-backlog.md) (con el [estado y el reparto de trabajo](docs/09-execution/08-status.md)) y las [decisiones (ADRs)](docs/10-decisions/01-adrs.md).

| Carpeta | Contenido |
|---|---|
| [00-foundation](docs/00-foundation) | Visión, principios, impacto, región, negocio, síntesis de la investigación |
| [01-product](docs/01-product) | Usuarios, recorridos, navegación, sistema visual, pantallas, copy y accesibilidad |
| [02-mvp](docs/02-mvp) | Scope, casos iniciales, fixture de demo, criterios de aceptación |
| [03-architecture](docs/03-architecture) | Stack, topología, fronteras de confianza, árbol del repo |
| [04-domain](docs/04-domain) | Pregunta, ciclo de vida, relevancia, tesis sellada, evidencia, consenso y ancla, exposición, decisión, oráculo, perfil del maker, identidad, categorías |
| [05-ai](docs/05-ai) | Agente de IA (brief y rival), esquema de salida, evaluación y leakage |
| [06-stellar](docs/06-stellar) | Red, interfaz del contrato, storage y eventos, hashes, wallet, prueba on-chain, pagos |
| [07-engineering](docs/07-engineering) | SQL, API, errores, reconciliación, fuentes de datos, entorno, setup, despliegue |
| [08-quality](docs/08-quality) | Seguridad, privacidad, pruebas, fixtures, CI |
| [09-execution](docs/09-execution) | Plan Scrum, product backlog (épicas e historias), sprints, calendario, guion de demo, checklist Codember, definition of done |
| [10-decisions](docs/10-decisions) | ADRs, preguntas abiertas, fuentes |

La investigación de base está en [research/](research/README.md). Las versiones anteriores de la documentación se conservan en [archive/](archive/README.md) como historial de decisiones; el historial de git de `archive/` y de `research/` empieza el 26 nov 2026.

## Equipo

| Integrante | GitHub | Rol |
|---|---|---|
| devmondoss | [@devmondoss](https://github.com/devmondoss) | Desarrollo completo: producto, contrato Soroban, backend, interfaz y operación (en pair programming con Claude Code) |

## Uso de IA

La investigación (informes Deep Research) y la documentación se elaboraron y organizaron con asistencia de herramientas de IA, entre ellas Claude Code y Cursor. El equipo revisa y es responsable del contenido. El código se escribe en pair programming con Claude Code y lo revisa y commitea el equipo; los PR #1 (pagos en testnet) y #2 (catálogo de diciembre) los prepararon agentes en la nube de Cursor (el commit del PR #2 lo declara con `Co-authored-by`). Dentro del producto, el agente de IA (brief de evidencia y rival de referencia) usa modelos a través de OpenRouter o, sin clave, la salida de un modelo real entregada por el operador y validada igual (ADR-040): el rival sellado el 3 dic en la pregunta `49184a6c-6331-46f7-8167-ba4f367fe6ad` lo produjo `claude-sonnet-5-5` desde Claude Code y así consta en su procedencia.

## Ejecutar en local

Requisitos: Node ≥ 22.12, Rust ≥ 1.91 con el target `wasm32v1-none` y stellar-cli 30.0.1.

```bash
npm ci
cp .env.example .env.local      # completar DATABASE_URL (Neon o Docker con compose.yaml)
npm run db:migrate
npm run dev                     # http://localhost:3000 · health en /api/v1/health
npm run lint && npm run typecheck && npm test
npm run contract:test && npm run contract:build
npm run contract:info            # lee el contrato desplegado y lo compara con deployment.json
```

Comandos del operador (las llaves `curator`, `resolver` y `agent` viven solo en el keystore de stellar-cli; ver el [runbook](docs/07-engineering/09-operations.md)):

```bash
npm run ops:daily                                  # reconcilia, resuelve lo vencido y publica por delante
# con PRAEV_LOCAL_OPS=1 en .env.local, el panel http://localhost:3000/operacion activa/desactiva la ejecución automática mientras la app local esté encendida
npm run question:fx   -- --date 2026-12-07 --threshold 3.470   # spec de tipo de cambio  → questions/live/
npm run question:rain -- --date 2026-12-07 --threshold 1       # spec de lluvia (Chulucanas)
npm run question:create  -- questions/live/<archivo>.json      # publica con su ancla
npm run question:bulk -- --dry-run                 # valida data/questions/catalogo-2026-12.json (123)
npm run question:bulk                              # crea el catálogo; omite id o título ya creado
npm run question:resolve -- <questionId>           # preview, confirmación y firma del resolvedor
npm run chain:reconcile                            # eventos del contrato → base (cursor real de getEvents)
npm run demo:seed                                  # ciclo DEMO: pregunta a +15 min con dos tesis selladas
npm run wallet:sim -- <questionId> <identidad>     # simula una wallet: prepare → firma → submit
npm run payment:e2e                                # dos pagos reales en testnet (cuentas nuevas; no usa llaves del operador)
npm run agent:brief -- <questionId>                # brief de evidencia (requiere OPENROUTER_API_KEY)
npm run agent:forecast -- <questionId>             # rival de IA; `--fixture` solo en preguntas DEMO
npm run proposal:review -- list                    # propuestas de takers
```

Si el puerto 5432 está bloqueado, `PRAEV_DB_HTTP=1` hace que `db:migrate`, `question:bulk` y `ops:daily` usen `@neondatabase/serverless` por el puerto 443. El detalle está en [06-env](docs/07-engineering/06-env.md) y la carga del catálogo en el [runbook](docs/07-engineering/09-operations.md).

App desplegada: https://praev.vercel.app

## Evidencia verificable (Stellar Testnet)

Contrato `PraevRegistry`: [`CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X`](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X). El ID, el hash del Wasm, las transacciones de subida y despliegue y el commit compilado están en [`deployment.json`](deployment.json).

**Ciclo DEMO completo (1 dic 2026)**, pregunta `ebbc4982-f6a8-4d82-9caf-97a41ef44fae` (simulación técnica, etiquetada):

| Paso | Transacción |
|---|---|
| Pregunta creada | [`98939d72…`](https://stellar.expert/explorer/testnet/tx/98939d7232f6593c32b13e3b57ab9abc63e3c370aa5ca4d3be80607dd262ab0a) |
| Tesis humana (de prueba) sellada | [`0bdca58e…`](https://stellar.expert/explorer/testnet/tx/0bdca58ea0506cfc5a95b21d4a88e7ce8c57ff03d0b5eab9b5ae9be9fe025676) |
| Tesis del rival de referencia (ficticio) sellada | [`afd121cb…`](https://stellar.expert/explorer/testnet/tx/afd121cb003f7d08134b8af0d2f620790fd84bfa27ea192ec3097b3bfcfe0259) |
| Resolución YES (12 + 16 = 28 mm > 25) | [`4f15be46…`](https://stellar.expert/explorer/testnet/tx/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2) |

Al cierre las tesis se revelaron (mediana 6500, humana 7000) y el perfil salió con Brier 0,090 y 0,160, los ejemplos exactos del [documento de reputación](docs/04-domain/10-reputation.md).

**Compruébalo sin confiar en praev:**

```bash
# La prueba completa: spec, recibos y manifest de resolución
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq '.receipts.resolution, .specHash'
# SHA-256 del manifest = evidence_hash anclado en la cadena
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq -r .manifestBytesB64 | base64 -d | shasum -a 256
```

O abre https://praev.vercel.app/verify/ebbc4982-f6a8-4d82-9caf-97a41ef44fae: tu navegador recalcula los hashes y los compara con el contrato.

**Preguntas LIVE** con fuentes oficiales (BCRP para el tipo de cambio, SENAMHI para la lluvia de Chulucanas) y su ancla histórica: ver [`/api/v1/questions?mode=LIVE`](https://praev.vercel.app/api/v1/questions?mode=LIVE).

**Estado del proyecto:** [docs/09-execution/08-status.md](docs/09-execution/08-status.md). **Guía para makers:** [docs/01-product/11-maker-guide.md](docs/01-product/11-maker-guide.md).

## Integración con Stellar / Cómo verificar

praev usa Stellar de dos maneras, las dos en **testnet** (no hay mainnet ni tokens propios):

1. **Registro.** El contrato Soroban guarda preguntas, compromisos de tesis y resoluciones.
2. **Pagos.** Una transferencia clásica de XLM o de USDC de Circle, firmada por quien paga. No es una apuesta: el precio es fijo y no depende del resultado. praev no custodia los fondos.

El detalle de los pagos (precios, memo, trustline, rutas) está en [docs/06-stellar/07-payments.md](docs/06-stellar/07-payments.md). La auditoría de la integración, con las 35 transacciones del contrato, está en [docs/evidencias-stellar.md](docs/evidencias-stellar.md).

### Qué hay en la cadena y qué no

| En la cadena | Fuera de la cadena (PostgreSQL) |
|---|---|
| Pregunta: hash de la especificación, resolvedor, modo y tiempos (`create_question`) | Texto de la pregunta, regla y bytes de la especificación |
| Tesis: solo el compromiso `SHA-256(tesis + sal)`, firmado por el maker (`submit_forecast`) | La tesis, oculta hasta el cierre |
| Resolución: SÍ/NO/INVÁLIDA + `evidence_hash` (`resolve` / `invalidate`) | Bytes de la fuente oficial y el manifest |
| Pago: monto, activo (XLM nativo o USDC de Circle), origen, destino y memo hash que cita la pregunta, la propuesta o el maker | El recibo (`payments`): estado, ledger y el texto cuyo hash es el memo. No hay saldo custodio |
| Eventos del contrato, reloj del ledger, autorización por rol | Reputación (Brier, skill…), recalculable desde los datos públicos. Los pagos no entran al score |

USDC de testnet, emisor de Circle verificado el 4 dic 2026: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`. No es el USDC de mainnet. No tiene valor real. Hace falta una línea de confianza en quien paga y en quien recibe.

### Contrato y cuentas

- **Contrato `PraevRegistry`:** [`CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X`](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X) (`contracts/praev-registry/src/lib.rs`).
- **Wasm:** `6d63f17913cdba2677cc2fc508b5563a2f32f96296ab111f80e713fd6020bab0` (`deployment.json`).
- **Subida y despliegue (28 nov 2026):** [`b9e71322…`](https://stellar.expert/explorer/testnet/tx/b9e71322984323ac894fd31d5289f176a63913cb2bc8c66b955e2afdf8f322dd) y [`46f0bfde…`](https://stellar.expert/explorer/testnet/tx/46f0bfdedd7cbfcb822c9df78b1d1b1f71d1a4355090180cf955f60aa1f35ef9).
- **Cuentas operativas:** curador `GBM6H4HBGNXGNKM4BX32CC3TCH6ALKDTAFRTNMBNSHB34ZSQL4QGBUPU`, resolvedor `GAN5CFF43LTYGVV46YBFD3ICYVWWCXDS2GLI3J3AHF3FQC3ZCR52257G`, agente `GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK`. La tesorería de los patrocinios es `PRAEV_TREASURY_ADDRESS` (pública, no va en el repo).

### Transacciones clave del registro

| Qué | Transacción |
|---|---|
| Pregunta DEMO creada (1 dic) | [`98939d72…`](https://stellar.expert/explorer/testnet/tx/98939d7232f6593c32b13e3b57ab9abc63e3c370aa5ca4d3be80607dd262ab0a) |
| Tesis sellada (cuenta técnica) | [`0bdca58e…`](https://stellar.expert/explorer/testnet/tx/0bdca58ea0506cfc5a95b21d4a88e7ce8c57ff03d0b5eab9b5ae9be9fe025676) |
| Tesis del agente de IA | [`afd121cb…`](https://stellar.expert/explorer/testnet/tx/afd121cb003f7d08134b8af0d2f620790fd84bfa27ea192ec3097b3bfcfe0259) |
| Resolución DEMO (SÍ) | [`4f15be46…`](https://stellar.expert/explorer/testnet/tx/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2) |
| Resolución LIVE con SENAMHI (lluvia en Chulucanas, SÍ) | [`ef294b79…`](https://stellar.expert/explorer/testnet/tx/ef294b79045bc68a633d579898ba3f7b57fd4914fff1bfb511a5e2ba0a80c7c9) |
| Tesis del agente en una pregunta LIVE abierta | [`6aff7a60…`](https://stellar.expert/explorer/testnet/tx/6aff7a60f4afad9aa38831477744cd75455b65a91d313639de01a79085a2c4bf) |

Los pagos de evidencia (cuentas generadas para la prueba, 10 XLM y 1 USDC) se listan en [docs/evidencias-stellar.md](docs/evidencias-stellar.md), al final. No están en la base de producción: el script no usa las llaves ni Postgres del operador.

### Cómo verificarlo sin confiar en praev

```bash
CID=CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X

# 1) Eventos del contrato, leídos de la red
curl -s "https://api.stellar.expert/explorer/testnet/contract/$CID/events?limit=200" | jq '._embedded.records | length'

# 2) Una transacción del registro: éxito, firmante y hora (resolución DEMO)
curl -s https://horizon-testnet.stellar.org/transactions/4f15be4626069f868b816e4d2a8bfb3b16d313cc22a8967c4acca73c03f740c2 \
  | jq '{successful, ledger, created_at, source_account}'

# 3) La prueba de praev y su hash de evidencia
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq '.receipts.resolution, .specHash'
curl -s https://praev.vercel.app/api/v1/proof/ebbc4982-f6a8-4d82-9caf-97a41ef44fae | jq -r .manifestBytesB64 | base64 -d | shasum -a 256
#    → 6f2e314347540f7f8d5e9a95bb62c333a591d45c3cc154aac14c9112a1e178f7

# 4) Un pago real de testnet (patrocinio de 10 XLM, 4 dic 2026): éxito, activo, monto, destino y memo
curl -s https://horizon-testnet.stellar.org/transactions/ce299fe3c6cd44a51cd0137c625e542b812491ae41aa84c629f348176fc0c189 | jq '{successful, memo_type, memo, source_account}'
curl -s https://horizon-testnet.stellar.org/transactions/ce299fe3c6cd44a51cd0137c625e542b812491ae41aa84c629f348176fc0c189/operations | jq '._embedded.records[] | {type, asset_type, asset_code, asset_issuer, amount, from, to}'

# 5) El emisor de USDC de Circle en testnet existe
curl -s "https://horizon-testnet.stellar.org/assets?asset_code=USDC&asset_issuer=GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5" | jq '._embedded.records | length'

# 6) Wasm y pruebas del contrato
stellar contract fetch --id $CID --network testnet --out-file praev.wasm && shasum -a 256 praev.wasm
#    → 6d63f17913cdba2677cc2fc508b5563a2f32f96296ab111f80e713fd6020bab0
cargo test --locked --manifest-path contracts/Cargo.toml
```

También puedes abrir <https://praev.vercel.app/verify/ebbc4982-f6a8-4d82-9caf-97a41ef44fae>: el navegador consulta el contrato en el RPC público y recalcula la especificación, los compromisos y los hashes, sin wallet.

## Limitaciones (a la fecha de entrega)

- **Solo testnet.** No hay mainnet, ni tokens propios, ni apuestas, ni custodia. Hay pagos de prueba en XLM y USDC de Circle (patrocinio y propina, precio fijo, sin valor real y sin depender del resultado). El reparto entre makers según la reputación previa todavía no está.
- **La firma con una wallet real aún no se ha probado de punta a punta.** El flujo preparar → firmar → enviar → confirmar está probado con una wallet simulada en testnet; la prueba con una extensión es el caso T25 de la [matriz de pruebas](docs/08-quality/03-tests.md) y figura como NOT RUN hasta que se ejecute.
- **Las tesis selladas hasta ahora son de cuentas técnicas del equipo**, no de personas reales; el perfil y el consenso solo cobran sentido con makers reales (se invitan con la [guía](docs/01-product/11-maker-guide.md)). Los casos DEMO están etiquetados y no cuentan en rankings reales.
- **El rival de IA real está pendiente de la clave del modelo.** El pipeline y la validación (ids de evidencia admitidos, corte temporal, abstención) están probados con un modelo falso; el rival de los DEMO es ficticio y está etiquetado.
- **El resolvedor es un operador explícito**, no una red descentralizada: calcula la regla sobre una fuente oficial, guarda los bytes exactos y ancla su hash, y el verificador los recalcula; un operador comprometido podría mentir. Comité y disputas son P1.
- **La resolución es manual** (un comando local con las llaves del equipo): sin cron, las preguntas que vencen esperan hasta la siguiente corrida.
- **Sin CSP completa ni límite por IP** (decisión razonada en [seguridad](docs/08-quality/01-security.md)); sin auditoría externa.
- **Sin pruebas de navegador automatizadas** ni prueba con lector de pantalla en un dispositivo real; el P&L de decisión vive en el navegador del taker y no se muestra en el perfil.
- **Fuentes:** BCRP (tipo de cambio de Perú) y SENAMHI (lluvia en Chulucanas). Brasil y Argentina no tienen adaptador todavía; las fuentes publican con retraso y pueden revisar datos.

## Código previo y de terceros

No hay código previo: todo se escribe durante el periodo oficial de la buildathon (14 nov – 4 dic 2026). Código de terceros:

| Origen | Uso | Licencia |
|---|---|---|
| `create-next-app` 16.4.6 | Scaffold inicial de la app (configuración de Next.js, TypeScript, ESLint y Tailwind), adaptado después | MIT |
| Dependencias npm y crates | Listadas con versión exacta en `package.json` y `contracts/Cargo.toml` | Las de cada paquete |
| `@electric-sql/pglite` 0.5.16 (solo desarrollo) | Postgres en Wasm para los tests de integración de la base | Apache-2.0 |
| Bindings TS del contrato | `src/server/stellar/bindings/`, generados por el CLI de `@stellar/stellar-sdk` 17.4.0 a partir del contrato desplegado | Apache-2.0 |

## Licencia

[MIT](LICENSE). Copyright (c) 2026 devmondoss.

# PRAEV — Revisión como jurado (Stellar Codember Perú 2026)

Fecha: viernes 4 dic 2026, 20:40 (hora Lima). Cierre: 23:59.
Base: `bases.md`, repo público `main` (`ff5f93d`), producción praev.vercel.app y contrato en testnet.

## Puntaje estimado

| Criterio (peso) | Hoy | Con arreglos |
|---|---|---|
| Uso de Stellar (25%) | 17.5 / 25 | ~20 |
| Funcionalidad y calidad técnica (25%) | 16.25 / 25 | ~20 |
| Problema e impacto (20%) | 12 / 20 | 15 |
| Innovación (15%) | 11 / 15 | 12 |
| Presentación y UX (15%) | 6 / 15 | 11 |
| **Total** | **~63 / 100** | **~78 / 100** |

Ojo: sin video y sin envío en APEX la entrega **no se evalúa** (§7). El Demo Day no suma puntos; solo cuentan el repo, el deploy en testnet y el video.

## Antes de las 23:59 (en orden)

1. 🔴 **Video ≤ 3 min.** Problema → pronóstico real sellado → tx en stellar.expert → `/verify` → contrato y pagos → estado honesto. 60–90 min; empezar a más tardar 22:15.
2. 🔴 **Envío en APEX**, idealmente antes de 23:30.
3. 🔴 **Línea de premios previos / SCF / Instaward** en el README: dejarla como afirmación firme (§6). Solo Anthony puede confirmarla.
4. 🔴 **Firmar un pronóstico real con Freighter (Varial)** en testnet, poner el hash en el README y marcar T25 como PASS. Sirve también de clip para el video.
5. 🟠 **Riesgo §5 (apuestas/especulación):** usar "pronósticos verificables, sin apuestas"; quitar la contradicción del README (mercado de anticipación vs no es mercado de predicción, comparación con Polymarket); cancelar u ocultar la pregunta del precio de XLM y la categoría criptoactivos en Proponer.
6. 🟠 **Portada:** desactivar el modal automático; titular "Pronostica el Perú. Demuestra que acertaste."; franja "Sin apuestas · Fuentes oficiales · Stellar Testnet"; enlace directo a `/verify`; wallet solo al momento de firmar.
7. 🟠 **Resolver preguntas vencidas** con `ops:daily` (5 siguen abiertas pasado su cierre).
8. 🟠 **`PRAEV_TREASURY_ADDRESS` en Vercel** (sin eso un pago da 500) y reemplazar `<HASH>` del ejemplo de pagos por una tx real.
9. 🟠 **Hash roto** de la tx de subida del contrato en `README.md:373` y `docs/evidencias-stellar.md:81` (el correcto está en `deployment.json`).
10. 🟡 **Tracción real:** 3–10 personas reales sellando pronósticos (hoy 145 de 148 preguntas sin pronóstico; Makers vacío). Sin cuentas falsas.
11. 🟡 **README:** TL;DR + "Cómo probar en 2 minutos"; categorías y fuentes al día; quitar Playwright (no existe); declarar Cursor en la sección de uso de IA.
12. 🟡 **Jerga:** tesis → pronóstico, ancla → probabilidad histórica, maker → pronosticador.

Si falta tiempo, cortar en este orden: 12, 11, 10. Nunca cortar 1, 2, 3, 4 ni 5.

## Confirmar Anthony (no verificable desde el repo)

- Registro en el Hub del checkpoint del 25 nov.
- Integrante peruano o residente en el equipo.
- Que PRAEV no recibió premios previos ni fondos SCF/Instaward.

## Antes del Demo Day (no suma puntos, pero ayuda)

- Botón mínimo de pago en la UI (2–3 h).
- Verificar el código del contrato en Stellar Expert.
- Revisar preguntas cuya respuesta ya puede ser pública (volumen Chancay de octubre, REINFO).
- Franja de preguntas destacadas en la portada; aligerar la home (1.19 MB).
- Pitch de 60 segundos (ver Anexo A).

---

# Anexo A — Jurado de producto

# PRAEV · Evaluación de jurado de PRODUCTO y NEGOCIO
**Stellar Codember Perú 2026** · hecha el vie 4 dic 2026, ~20:45 (hora de Lima, UTC-5) · quedan ~3 h 15 min para el cierre (23:59).
Alcance: solo **Problema e impacto**, **Innovación** y **Presentación y experiencia de usuario** (más viabilidad de negocio donde las bases la tocan). Uso de Stellar y Funcionalidad técnica los evalúa otro agente.
No se modificó el repo, la base de datos ni el sitio. Fuentes: `bases.md`, 13 capturas de `/workspace/praev-ux/`, https://praev.vercel.app (texto), clon público de `main` (`ff5f93d`, 85 commits) en `/workspace/praev-jurado/repo`, `catalogo-eventos.md`, `informe-revision-praev.md`.

---

## 1. La rúbrica, tal como está escrita en las bases

**§8 Evaluación** (citas textuales):

> "El jurado estará conformado por personas del ecosistema Stellar y tecnológico. Evaluará el repositorio, el despliegue en testnet y el video, de modo que todos los equipos compitan en las mismas condiciones, estén o no en Lima."
> "Desempate: decisión del jurado."
> "El jurado puede declarar desierto un puesto si ningún proyecto cumple los requisitos mínimos."
> "Las decisiones del jurado son inapelables."
> "El jurado no califica las presentaciones del Demo Day: los puestos se definen solo con la evaluación de los entregables."

| Criterio | Qué se evalúa (textual) | Peso |
|---|---|---|
| Uso de Stellar | "Qué tan bien aprovecha la red: contratos, pagos, activos y cuentas." | 25% |
| Funcionalidad y calidad técnica | "Que funcione en testnet, código ordenado y documentado." | 25% |
| **Problema e impacto** | "Relevancia del problema y claridad del usuario objetivo." | **20%** |
| **Innovación** | "Originalidad de la propuesta o del enfoque." | **15%** |
| **Presentación y experiencia de usuario** | "Claridad del video y facilidad de uso." | **15%** |

**§7 Entregables** (todo hasta "viernes 4 de diciembre, a las 11:59 p. m., en APEX"):
- "Enlace al repositorio público de GitHub."
- "README con: problema que resuelve, solución, arquitectura, cómo ejecutarlo, ID del contrato o direcciones en testnet, integrantes y uso de IA o código previo."
- "Video demo de máximo 3 minutos (YouTube no listado, Google Drive o Loom con acceso abierto) que muestre el producto funcionando y explique el problema."
- "Enlace a la app desplegada, si aplica."
- "Las entregas fuera de plazo o incompletas no serán evaluadas."

**§9 Demo Day:** "Cada equipo presentará un pitch de 3 minutos. Los equipos que no puedan asistir podrán presentar su video pitch." / "Las presentaciones no se califican." / "La organización podrá otorgar menciones especiales."

**§5 Temática** (la línea roja): "No se aceptarán proyectos centrados en especulación con activos digitales, juegos de azar, esquemas de inversión con rendimientos prometidos ni lanzamiento de tokens con fines especulativos."

**§6 Elegibilidad:** "No son elegibles los proyectos que hayan ganado premios en hackatones o buildathons anteriores, ni los que hayan recibido un Instaward o financiamiento del Stellar Community Fund (SCF)." "Solo se evaluará el trabajo realizado durante la buildathon."

**§13 Descalificación:** "Plagio o presentar trabajo previo como si fuera nuevo sin declararlo." / "Proyectos que incumplan la sección 5 o promuevan actividades ilegales." / "Presentar un proyecto no elegible según la sección 6."

### Lo que esto implica (lectura de jurado)
1. **El video es el 15 % de "Presentación" y además es requisito de elegibilidad.** Hoy el README dice "Video demo (≤ 3 min): pendiente". Sin video la entrega está "incompleta" y "no será evaluada".
2. **El Demo Day NO puntúa.** El pitch en vivo sirve para conectar y para una posible "mención especial"; el primer puesto lo deciden repo + despliegue + video. Por eso el video y el README son el pitch real.
3. **Las bases no piden viabilidad de negocio ni modelo de ingresos.** Solo entra por "Problema e impacto" (relevancia + "claridad del usuario objetivo"). Un modelo de negocio inflado no suma; un usuario difuso resta.
4. **"Juegos de azar / especulación" es causal de descalificación.** Para PRAEV, que se parece a un mercado de predicción, el encuadre "sin apuestas" no es un tema de UX: es un tema de elegibilidad.
5. **El jurado evalúa por separado a personas que no están en Lima y nunca verán al equipo:** todo lo que no esté en el video, el README o el sitio, no existe.

---

## 2. Puntajes por criterio

Las bases **no definen una escala** (solo pesos). Uso **puntos sobre el peso de cada criterio** y, entre paréntesis, su equivalente a 10. "Hoy" = estado actual (sin video, README con pendientes). "Con arreglos" = si se ejecuta la lista de la sección 3 antes de las 23:59.

| Criterio (peso) | Hoy | Con arreglos | Justificación |
|---|---|---|---|
| **Problema e impacto (20)** | **12 / 20** (6/10) | **15 / 20** (7,5/10) | **A favor:** problema real y bien articulado ("pronósticos sin rendición de cuentas", README §1); relevancia peruana evidente (tipo de cambio BCRP, lluvia SENAMHI en Piura, puertos Callao/Chancay, El Niño, anchoveta); 138 preguntas con fuente oficial y fecha; capa pública gratuita. **En contra:** el "usuario objetivo" es **tres usuarios a la vez** (takers, makers, comunidades) y ninguno tiene nombre ni cara (el criterio dice "claridad del usuario objetivo"); cero usuarios reales (1 tesis sellada en 138 preguntas, de una cuenta técnica del equipo; Makers vacío); hipótesis H5 de disposición a pagar sin una sola entrevista; el impacto social está solo en el README, no en el producto. |
| **Innovación (15)** | **11 / 15** (7,3/10) | **12 / 15** (8/10) | **A favor:** combinación poco común: tesis estructurada (probabilidad + razones + "qué me haría cambiar de opinión") sellada con compromiso y revelada al cierre, resolución con fuente oficial pactada, verificador que recalcula todo en el navegador, rival de IA bajo las mismas reglas, y perfil con Brier/skill vs ancla. La página `/verify` es lo más original y lo menos visible. **En contra:** el concepto "pronóstico + mercado" se percibe como Metaculus/Polymarket; el resolvedor es un operador (no un oráculo descentralizado), el rival de IA real depende de un caso sellado a mano y el README lo reconoce; la novedad no se *ve* en la portada. |
| **Presentación y UX (15)** | **6 / 15** (4/10) | **11 / 15** (7,3/10) | **Hoy:** no hay video (requisito); la portada no dice para quién es, por qué Stellar ni que no es una apuesta; el modal de bienvenida tapa el hero; el nudge "Conecta tu wallet" aparece antes de elegir una pregunta; jerga (tesis sellada, ancla, maker, taker, radar, SELLADAS, Brier, TEU); estados vacíos por todos lados ("Sin tesis aún" ×4, Makers vacío); las preguntas cerradas no muestran el resultado; Metodología es un muro de texto; para probar el flujo central hay que instalar una wallet y la firma con wallet real figura como NOT RUN (README, Limitaciones, caso T25). **Fortalezas:** diseño sobrio y consistente, móvil primero, tema claro/oscuro, `/verify` excelente. |
| Total de los 3 criterios (50) | **29 / 50** | **38 / 50** | La diferencia entre "buen proyecto" y "primer puesto" en estos tres criterios son ~9 puntos y casi todos dependen del video, la portada y el README, no de código nuevo. |

> Advertencia: estos puntajes son una estimación mía como jurado exigente, no un cálculo del jurado real. Un proyecto con 25/25 en Stellar y Funcionalidad puede perder el primer lugar solo por esta diferencia.

---

## 3. Lo que nos baja puntos o nos deja sin el 1.er puesto (ordenado por gravedad)

Leyenda de plazo: **[HOY]** = antes de las 23:59 de hoy · **[D-DAY]** = antes del Demo Day, sáb 5 dic 9:00 · **[DESPUÉS]** = tras la evaluación.
Los tiempos son estimaciones de una persona; el equipo es de 1.

### 1. Falta el video demo → entrega "incompleta" · Gravedad: **CRÍTICA (eliminatoria)** · [HOY]
- **Evidencia:** README línea 19: "**Video demo (≤ 3 min):** pendiente. El titular debe reemplazar esta línea por el enlace público…". Bases §7: "Las entregas fuera de plazo o incompletas no serán evaluadas."
- **Arreglo:** grabar con el guion de la sección 5 (Loom o YouTube no listado, **acceso abierto**; probar el enlace en una ventana de incógnito). Pegar el enlace en el README (reemplazar la línea 19) y en APEX.
- **Texto exacto para el README:** `**Video demo (3 min):** [Ver en Loom](URL) · **App:** https://praev.vercel.app · **Verificar un resultado sin confiar en nosotros:** https://praev.vercel.app/verify/<ID de una pregunta LIVE resuelta>`
- **Tiempo:** 60–75 min (ensayo + 2 tomas + subida). **Empezar a grabar a más tardar a las 22:15.**

### 2. El README declara "Premios y financiación previos: pendiente de confirmación" · Gravedad: **CRÍTICA (elegibilidad §6, §13)** · [HOY]
- **Evidencia:** README líneas 21–22: "pendiente de confirmación del titular… Si no es cierto, hay que quitarla: las bases descalifican a ganadores previos…". Un jurado lo lee como "ni el propio equipo sabe si es elegible".
- **Arreglo (solo si es verdad; lo confirma el titular):** reemplazar el párrafo por: `**Premios y financiación previos:** ninguno. praev no ha ganado premios en hackatones o buildathons anteriores y no ha recibido Instaward ni financiamiento del Stellar Community Fund (SCF). Todo el código se escribió durante el periodo oficial (14 nov – 4 dic 2026).`
- **Tiempo:** 5 min. Quitar también los comentarios internos tipo "El titular debe…" del README: no deben verse en un entregable.

### 3. La portada no explica quién, por qué ni "sin apuestas"; el modal la tapa · Gravedad: **ALTA** (Presentación/UX 15 % y Problema 20 %) · [HOY]
- **Evidencia:** captura `01-home-above-fold.png`: titular "Pronostica lo que va a pasar." + "Firma tu respuesta. Una fuente oficial decide quién acertó." No dice para quién es ni que no es una apuesta. `01a…01d`: el modal de 4 pasos tapa el hero y el aviso "praev no es una casa de apuestas" está en el **paso 4/4**. Además aparece "// Paso 1/4 Conecta tu wallet" antes de que el usuario elija nada.
- **Arreglo:** usar el copy de la sección 4 de este informe; **el modal no debe abrirse solo** (reemplazarlo por una franja de 3 líneas en la portada); ocultar "Conecta tu wallet" hasta que el usuario llegue al paso "Firma".
- **Tiempo:** 30–45 min si son cambios de texto y de estado inicial del modal. Es lo de mayor retorno por minuto después del video.

### 4. Cero tracción: la plataforma está vacía de personas · Gravedad: **ALTA** (Problema e impacto) · [HOY parcial / D-DAY]
- **Evidencia:** solo 1 pregunta con "1 tesis sellada" entre 138 (home), cuentas técnicas del equipo según README "Limitaciones"; `07-makers.png`: "Sin historial LIVE todavía"; `09-home-resueltas-filter.png`: las 2 LIVE resueltas dicen "Sin tesis aún".
- **Arreglo:** esta noche pedir a **5–10 personas reales** (colegas, estudiantes, amigos con wallet Freighter en testnet) que sellen un pronóstico en 3 preguntas que cierran el 5–7 dic o después. No crear cuentas falsas ni inflar números: el README ya dice que las anteriores eran técnicas. Si no llega nadie, declararlo con honestidad y convertirlo en plan: `Piloto abierto: hoy hay N pronósticos de N personas; la meta de la semana es 20 pronosticadores (hipótesis H7).`
- **Tiempo:** 20 min de mensajes hoy + seguimiento mañana. Sirve también como material para el video ("N personas ya sellaron").

### 5. Usuario objetivo difuso: tres segmentos y vocabulario interno · Gravedad: **ALTA** (el criterio dice textualmente "claridad del usuario objetivo") · [HOY]
- **Evidencia:** README "Para quién": "takers (organizaciones y personas que deciden bajo incertidumbre externa) y makers (analistas…)… las comunidades afectadas acceden gratis". Tres públicos + términos propios.
- **Arreglo:** elegir **un** usuario protagonista para el video y la primera pantalla del README, y dejar los otros como "también". Propuesta: **quien decide** (ejemplo concreto: "la tesorera de una importadora en Lima que decide cuándo comprar dólares", "el productor de Piura que decide si siembra antes de la lluvia", "el armador que decide si zarpa"). Los pronosticadores son la oferta que lo sirve.
- **Texto exacto para el README (insertar bajo el título):** `**Para quién:** para quien tiene que decidir antes de que algo ocurra en el Perú: una importadora que debe comprar dólares, un agricultor de Piura que decide si siembra, una empresa de logística que planifica el Callao o Chancay. Reciben una probabilidad con razones de pronosticadores con historial verificable, antes del evento. Los pronosticadores (analistas, estudiantes, profesionales) construyen un historial público de aciertos que nadie puede editar.`
- **Tiempo:** 10 min.

### 6. El encuadre "sin apuestas" es ambiguo y roza la línea roja de §5 · Gravedad: **ALTA** (riesgo de descalificación, aunque la probabilidad sea baja) · [HOY]
- **Evidencia:**
  - README línea 6: "Es un **mercado** de anticipación con dos lados", y más abajo "No es un mercado de predicción ni de apuestas": se contradicen.
  - README compara explícitamente con "Kalshi, Polymarket".
  - Los pagos existen ("sponsor 10 XLM / 1 USDC", "propina") y un jurado apurado puede leer "pago + pronóstico = apuesta".
  - `08-proponer.png` y el catálogo incluyen "Precio de criptoactivos" y cuatro preguntas "Stellar y cripto": roza "especulación con activos digitales" (§5).
  - El aviso de "no es una casa de apuestas" está escondido en el paso 4 del modal.
- **Contexto legal (para el pitch, no es asesoría):** en Perú, la Ley 31557 (reglamento DS 005-2023-MINCETUR) regula "juegos de azar a distancia" y "apuestas deportivas a distancia", con MINCETUR como autoridad. Esos regímenes parten de **apostar dinero sobre un resultado**. PRAEV evita ese supuesto: nadie arriesga dinero sobre el resultado, el precio de patrocinio/propina es fijo y no depende de acertar, y no hay custodia. Conviene que el equipo lo valide con un abogado antes de pasar a mainnet; para la buildathon basta con explicarlo claro. Verificar texto vigente antes de citarlo en público.
- **Arreglo:**
  1. Cambiar el vocabulario en README, portada y video: "plataforma de **pronósticos verificables**", no "mercado", no "apostar", no "predicción de mercado". Si hay que comparar, decir "no es Polymarket: aquí nadie pone dinero sobre el resultado".
  2. Poner arriba (portada y README) este recuadro de 3 hechos: `**Sin apuestas.** (1) Nadie pone dinero sobre un resultado. (2) Los pagos de prueba (patrocinar una pregunta, agradecer una tesis) tienen precio fijo y no dependen de quién acierte. (3) praev no custodia fondos y todo corre en Stellar Testnet.`
  3. Ocultar o retirar de la vista las preguntas de precios de criptoactivos y reducir a lo mínimo las de "Stellar y cripto" (la de transacciones diarias de Stellar es inofensiva; el resto de cripto no aporta y suma riesgo).
  4. En el video, no mostrar ninguna pantalla donde el pago parezca una "entrada" o un "premio".
- **Tiempo:** 25 min (texto) + 10 min (ocultar categoría).

### 7. README: contradice el producto actual y entierra el pitch · Gravedad: **ALTA** (el README es parte de lo que "evalúa" el jurado) · [HOY]
- **Evidencia:** README "MVP": "dos categorías de partida" (economía y finanzas, clima) cuando el sitio muestra **24 categorías y 138 preguntas**; "Fuentes: BCRP… y SENAMHI (lluvia en Chulucanas)"; "las tesis selladas hasta ahora son de cuentas técnicas"; sección Lean Canvas, Hipótesis y Tablas antes de "Ejecutar en local" (446 líneas); `archive/` descrito como "se eliminarán cuando empiece el desarrollo". El primer commit se llama "Add Pravef product and technical specification" (nombre anterior).
- **Arreglo:**
  - Agregar arriba un **TL;DR de 5 líneas** con: qué es, para quién, 3 enlaces (app, video, `/verify`), contrato en testnet, qué se puede probar en 2 minutos.
  - Actualizar la sección MVP al estado real: `138 preguntas LIVE en 24 categorías (economía, finanzas, clima, riesgos, logística, salud, normas…); resolución automática con BCRP y SENAMHI; el resto, por el operador con la fuente oficial; contrato PraevRegistry en testnet (CD6NNKKS…KY5X).`
  - Añadir "Cómo probar en 2 minutos": instalar Freighter, cambiar a Testnet, fondear con Friendbot, abrir la pregunta X, sellar, abrir `/verify`.
  - Una captura o GIF del flujo y de `/verify`.
  - Aclarar en "Código previo": que `research/` y `docs/` se elaboraron durante el periodo y que no hay código previo (ya dice que no hay; añadir fechas).
- **Tiempo:** 25–30 min.

### 8. Probar el flujo central exige wallet y la firma real nunca se probó de punta a punta · Gravedad: **ALTA** (Presentación y UX: "facilidad de uso"; y riesgo de que el video falle) · [HOY]
- **Evidencia:** README Limitaciones: "La firma con una wallet real aún no se ha probado de punta a punta… caso T25… NOT RUN". `03-question-detail-top.png`: el formulario pide el pronóstico en 3 pasos, y el sello requiere wallet.
- **Arreglo:** hoy mismo, **antes de grabar**, hacer el recorrido completo con Freighter en testnet (conectar → estimar → razones → firmar → ver tx en stellar.expert → `/verify`) y anotar el resultado en el README (cambiar NOT RUN por PASS con fecha). Plan B para el video: tener ya sellada una tesis con la wallet del equipo y mostrar la transacción. Plan B para el jurado: sección "Cómo probar en 2 minutos" (punto 7).
- **Tiempo:** 30 min. Esta es la mayor incertidumbre técnica del video.

### 9. Jerga interna en toda la interfaz · Gravedad: **MEDIA-ALTA** · [HOY para lo visible en portada y modal; D-DAY el resto]
- **Evidencia:** capturas 01–04 (`ANCLA`, `SELLADAS`, `TESIS`, "maker", "radar", "Sin tesis aún", "TEU", "APN").
- **Arreglo (tabla de reemplazos; los textos se pueden cambiar sin tocar la lógica):**

| Hoy | Cambiar por |
|---|---|
| tesis | pronóstico |
| tesis sellada | pronóstico sellado |
| Sin tesis aún | Sé el primero en pronosticar |
| SELLADAS | PRONÓSTICOS SELLADOS |
| ANCLA | Probabilidad histórica |
| "Punto de partida" | "Cuántas veces ocurrió antes" |
| maker | pronosticador |
| taker | quien decide (o "quien pregunta") |
| RADAR (pestaña) | PREGUNTAS |
| "Conecta tu wallet" | "Conecta tu wallet para firmar (solo al final)" |
| Brier (menor es mejor) | Puntaje de error (menor es mejor) |
| TEU, APN, PCM, REINFO… | desarrollar la sigla en la primera mención de cada pregunta: "TEU (contenedores)", "APN (Autoridad Portuaria Nacional)" |

- **Tiempo:** 30–40 min para los textos visibles; el resto, mañana.

### 10. Las primeras tarjetas son las menos convincentes y caducan esta noche · Gravedad: **MEDIA-ALTA** (primera impresión de "Problema e impacto") · [HOY / D-DAY]
- **Evidencia:** `01-home-above-fold.png`: las tres primeras preguntas son de TEU de contenedores (jerga), todas con "Cierra en 2 h" (23:00 de hoy) y la cuarta "lluvia en Chulucanas superará 2 mm" (cierra 00:00 del 5 dic). El orden es "las que cierran antes", no "las que más importan". Cuando el jurado entre (5–7 dic), esas habrán cerrado y estarán "Por resolver".
- **Arreglo:** una franja de **"Destacadas"** con 3 preguntas de alto valor y horizonte largo (tasa de referencia del BCRP del 11 dic, tipo de cambio, inflación de diciembre, alerta ENFEN, cambio de premier), antes del listado. Si no se puede programar hoy, **reordenar por relevancia** (campo del catálogo "valor para decidir: alto") o, al menos, grabar el video entrando por una de esas.
- **Tiempo:** 30–60 min según cómo esté el listado.

### 11. La página `/verify` es lo mejor del producto y no se llega a ella · Gravedad: **MEDIA** (Innovación 15 % y Presentación) · [HOY]
- **Evidencia:** `05-verify-page.png`: "Tu navegador recalcula los hashes… No tienes que confiar en nosotros." con ✔ de spec, compromisos, resultado y evidencia. Desde la portada no hay un enlace; está solo en el pie ("Fuentes", "Repositorio") y en el README con un caso DEMO.
- **Arreglo:** botón secundario en la portada **"Verificar un resultado real"** que lleve al `/verify` de una pregunta LIVE resuelta (hay 2: tipo de cambio del 2 dic y lluvia en Chulucanas del 2–3 dic), y un enlace "Verificar" en cada tarjeta resuelta. Cambiar en el README el enlace principal del caso DEMO por el de una pregunta LIVE.
- **Tiempo:** 15–20 min.

### 12. Las preguntas resueltas no muestran el resultado · Gravedad: **MEDIA** · [D-DAY]
- **Evidencia:** `09-home-resueltas-filter.png`: las tarjetas "Resuelta" siguen diciendo "Sin tesis aún" y no muestran SÍ/NO, el valor oficial ni la fuente.
- **Arreglo:** en la tarjeta resuelta mostrar `Resultado: SÍ · valor oficial 3,462 · fuente BCRP · Verificar`. Es la prueba de que "una fuente oficial decide".
- **Tiempo:** 30 min.

### 13. Metodología es un muro de texto · Gravedad: **MEDIA** · [D-DAY]
- **Evidencia:** `06-methodology.png`: 5 secciones de párrafos densos ("se une con una sal aleatoria de 32 bytes y se calcula su SHA-256…").
- **Arreglo:** antes del texto, un resumen de 3 pasos con ícono: **1. Pregunta con fuente y fecha → 2. Pronóstico sellado en Stellar → 3. Resultado oficial verificable**; el resto detrás de "Ver detalle técnico".
- **Tiempo:** 20–30 min.

### 14. Sobreventa posible del rival de IA y del resolvedor · Gravedad: **MEDIA** (credibilidad ante un jurado técnico) · [HOY, solo en el discurso]
- **Evidencia:** README "Limitaciones": "El rival de IA real está pendiente de la clave del modelo…", "El resolvedor es un operador explícito… un operador comprometido podría mentir", "La resolución es manual". En cambio la portada del README vende "agente de IA como rival" y "no se puede copiar".
- **Arreglo:** en video y pitch decir exactamente lo que existe: `un rival de IA ya selló su tesis en una pregunta; la resolución la firma un operador con la fuente oficial y cualquiera puede recalcularla`. La honestidad sobre límites suma credibilidad; descubrirlos sube sospecha.
- **Tiempo:** 0 min (solo cuidar el guion).

### 15. Negocio sin evidencia de disposición a pagar · Gravedad: **MEDIA-BAJA** (las bases no lo puntúan, pero un jurado de ecosistema pregunta "¿quién paga?") · [D-DAY]
- **Evidencia:** README hipótesis H5: "15–20 entrevistas y 3 pilotos con precio… Se descarta si nadie acepta una propuesta pagada"; hoy 0 entrevistas. El "ingreso" de testnet no es ingreso.
- **Arreglo:** una frase honesta de modelo en el pitch (ver sección 6): quien decide paga un **precio fijo por pregunta** (hoy 10 XLM o 1 USDC de prueba) y la capa pública es gratis; "hoy es hipótesis y la siguiente semana la probamos con 3 entrevistas". Si ya hay alguna conversación real (por ejemplo, con la gerente de la plataforma de inclusión laboral que mencionó el equipo), citarla **solo si de verdad pidió usarlo**; no fabricar interés.
- **Tiempo:** 10 min de redacción; las entrevistas, después.

### 16. Impacto social y peruano solo escrito, no visto · Gravedad: **MEDIA-BAJA** · [D-DAY]
- **Evidencia:** el README dice "Las comunidades afectadas acceden gratis a la capa pública" y "economías productivas expuestas a shocks externos", pero la interfaz es genérica y la primera pantalla no tiene ninguna señal peruana (salvo las preguntas).
- **Arreglo:** en la portada, una línea con un hecho verificable sin cifras inventadas: `Hecho para el Perú: el dólar (BCRP), la lluvia en Piura (SENAMHI), los puertos del Callao y Chancay (APN)…`. En el video, un ejemplo concreto: El Niño costero de 2017 y el ciclón Yaku de 2023 golpearon el norte del país; una pregunta de lluvia con fuente SENAMHI es exactamente la señal que un agricultor o municipio necesita. No agregar estadísticas sin fuente.
- **Tiempo:** 10 min.

### 17. Equipo de 1 persona, ritmo de commits y trabajo previo · Gravedad: **BAJA** · [HOY revisar]
- **Evidencia:** 85 commits desde el 25 nov, con 35 el 1 dic; el primer commit es documentación (nombre "Pravef"); `archive/` y `research/` tienen material anterior al código. Las bases §6: "Solo se evaluará el trabajo realizado durante la buildathon" y §13 descalifica "presentar trabajo previo como si fuera nuevo sin declararlo".
- **Arreglo:** confirmar que nada de `archive/` ni `research/` es anterior al 14 nov, o declararlo con fecha en "Código previo y de terceros". Mantener visible "pair programming con Claude Code" (ya está).
- **Tiempo:** 5 min.

### Tabla resumen
| # | Riesgo | Gravedad | Plazo | Tiempo |
|---|---|---|---|---|
| 1 | Sin video | Crítica | HOY | 60–75 min |
| 2 | Línea "premios previos: pendiente" | Crítica | HOY | 5 min |
| 3 | Portada sin quién/por qué/sin apuestas + modal | Alta | HOY | 30–45 min |
| 4 | Cero tracción | Alta | HOY parcial / D-DAY | 20 min + |
| 5 | Usuario objetivo difuso | Alta | HOY | 10 min |
| 6 | "Sin apuestas" ambiguo (§5) | Alta | HOY | 35 min |
| 7 | README desactualizado y pitch enterrado | Alta | HOY | 25–30 min |
| 8 | Firma con wallet real no probada | Alta | HOY | 30 min |
| 9 | Jerga | Media-alta | HOY / D-DAY | 30–40 min |
| 10 | Tarjetas iniciales débiles y caducas | Media-alta | HOY / D-DAY | 30–60 min |
| 11 | `/verify` no enlazada | Media | HOY | 15–20 min |
| 12 | Resueltas sin resultado | Media | D-DAY | 30 min |
| 13 | Metodología muro de texto | Media | D-DAY | 20–30 min |
| 14 | Sobreventa de IA/resolvedor | Media | HOY (guion) | 0 |
| 15 | Negocio sin evidencia | Media-baja | D-DAY | 10 min |
| 16 | Impacto peruano no visible | Media-baja | D-DAY | 10 min |
| 17 | Trabajo previo / commits | Baja | HOY | 5 min |

### Plan realista para las 3 h 15 min que quedan (si se aprueba)
| Hora (Lima) | Qué |
|---|---|
| 20:50–21:10 | #2 (línea de premios, si es cierto), #5 y #6 en README; mensajes a 5–10 personas (#4) |
| 21:10–21:40 | #8: prueba completa con Freighter y apuntar el resultado |
| 21:40–22:15 | #3, #9 (solo lo visible), #11 en la portada; #7 (TL;DR y MVP actualizado) |
| 22:15–23:10 | Grabar y subir el video (#1) con la portada nueva |
| 23:10–23:40 | Pegar el enlace del video en README y APEX; enviar; verificar en incógnito que el repo, la app y el video abren sin sesión |
| 23:40–23:59 | Colchón. No tocar código |

Si hay que sacrificar algo, sacrificar en este orden: #10, #9 (parcial), #7 (parcial). **No sacrificar nunca:** #1, #2, #6, #8.

---

## 4. Propuesta de nuevo hero

**Titular (H1):**
> Pronostica el Perú. Demuestra que acertaste.

**Subtítulo:**
> Preguntas sobre el dólar, las tasas, la lluvia en Piura o los puertos del Callao, resueltas por fuentes oficiales. Tu pronóstico queda sellado en Stellar antes del resultado: nadie, ni nosotros, puede cambiarlo.

**3 puntos:**
- **Para quien decide:** recibe una probabilidad con razones de pronosticadores con historial verificable, antes de que ocurra.
- **Para quien sabe:** construye un historial público de aciertos que nadie puede editar.
- **Sin confiar en nadie:** el navegador recalcula cada resultado contra Stellar. Pruébalo en un clic.

**Franja de confianza (debajo, una línea, siempre visible):**
> **Sin apuestas:** nadie pone dinero sobre un resultado · Fuentes oficiales: BCRP, SENAMHI, APN… · Stellar Testnet

**Orden de los botones (CTAs):**
1. **Pronosticar ahora** (primario, lleva a una pregunta destacada, sin pedir wallet todavía)
2. **Verificar un resultado real** (secundario, lleva a `/verify` de una pregunta LIVE resuelta)
3. **Cómo funciona (30 s)** (terciario, enlace; abre una franja de 3 pasos, no un modal)
4. *Conectar wallet* solo aparece en el paso "Firmar", no en la portada.

**Cambios de comportamiento asociados:** el modal de bienvenida no se abre solo; el aviso "no es una casa de apuestas" pasa de paso 4/4 a la franja de confianza; las 3 "Destacadas" van antes del listado.

**Variante más corta para el README (primeras 3 líneas):**
> **praev** — pronósticos verificables sobre lo que le importa al Perú. Cada pronóstico se sella en Stellar antes del resultado y una fuente oficial (BCRP, SENAMHI…) decide quién acertó; cualquiera puede verificarlo sin confiar en nosotros. **Sin apuestas:** nadie pone dinero sobre un resultado.

---

## 5. Guion del video: 3:00 exactos (máximo permitido por las bases)

Requisitos de las bases: "muestre el producto funcionando y explique el problema". Estructura: problema → producto funcionando → verificación → Stellar → honestidad. Ritmo de voz: ~2,5 palabras/s. Grabar en 1080p, pantalla del navegador en tema claro (más legible), zoom 125 %, ventanas listas y logueadas antes, **sin mostrar claves, `.env` ni correos**.

Preparación previa: wallet Freighter en Testnet con fondos; una pregunta destacada abierta; una pregunta LIVE resuelta con su `/verify` abierto en otra pestaña; la tx de un pronóstico sellado abierta en stellar.expert; pestaña del contrato en stellar.expert.

| Tiempo | Pantalla | Voz (texto exacto) | En pantalla (rótulo) |
|---|---|---|---|
| 0:00–0:10 | Portada de praev (nuevo hero), sin modal | "Cada semana alguien en el Perú decide si compra dólares, si siembra o si zarpa, guiándose por pronósticos que nadie comprueba después." | "¿Quién acertó? Nadie lo sabe." |
| 0:10–0:20 | Mismo hero, resaltar el titular | "Presento praev: pronósticos verificables sobre lo que le importa al Perú. Cada pronóstico se sella en Stellar antes del resultado y una fuente oficial decide quién acertó." | "Pronostica el Perú. Demuestra que acertaste." |
| 0:20–0:30 | Franja "Sin apuestas" y subrayar | "Y atención: no es una apuesta. Nadie pone dinero sobre un resultado, el precio de los pagos es fijo y no depende de quién gane." | "Sin apuestas" |
| 0:30–0:45 | Abrir una pregunta destacada (ej. tasa de referencia del BCRP del 11 dic). Señalar fuente, umbral, fecha de cierre | "Cada pregunta tiene una regla, una fuente oficial y una fecha, congeladas desde el inicio. Esta pregunta: si el BCRP subirá su tasa de referencia el 11 de diciembre." | "Regla y fuente congeladas" |
| 0:45–1:00 | Señalar "Probabilidad histórica" y el modo de decisión | "Para pronosticar, praev te muestra con qué frecuencia ocurrió antes. Esa es la probabilidad de partida. Tú decides si crees que esta vez será distinto." | "Probabilidad histórica: X %" |
| 1:00–1:20 | Mover el control a un valor, escribir razones, avanzar a Firma | "Pones tu probabilidad, explicas tus razones y qué te haría cambiar de opinión. Es el pronóstico de una persona, no un clic." | "Probabilidad · Razones · Firma" |
| 1:20–1:40 | Conectar Freighter (primera vez que aparece la wallet), firmar, mostrar confirmación y abrir la tx en stellar.expert | "Firmo con mi wallet de Stellar. Queda sellado en la cadena: ni yo ni praev podemos cambiarlo, y nadie más lo ve hasta que cierre la pregunta." | "Sellado en Stellar" + hash |
| 1:40–2:05 | Ir a la pregunta LIVE resuelta, mostrar "Resultado" y pulsar "Verificar" (`/verify`); pasar por los ✔ | "Cuando la fuente oficial publica el dato, se resuelve y queda la evidencia. Esta es la prueba: tu propio navegador recalcula los hashes y los compara con el contrato. No tienes que confiar en nosotros." | "Todo coincide con lo anclado en la cadena" |
| 2:05–2:25 | stellar.expert con el contrato `CD6NNKKS…` y la lista de transacciones; breve vistazo a la pantalla de patrocinio (precio fijo) | "Esto corre en Stellar Testnet: un contrato Soroban guarda las preguntas, los pronósticos sellados y los resultados, y los pagos en XLM y USDC tienen precio fijo, sin custodia." | "Soroban · XLM · USDC · testnet" |
| 2:25–2:40 | Volver a la portada, desplazar las categorías y el contador | "Hoy hay 138 preguntas en 24 categorías del Perú: dólar, tasas, inflación, lluvia, puertos, minería, salud y normas, con fuentes como el BCRP, SENAMHI y la APN." | "138 preguntas · 24 categorías" |
| 2:40–2:52 | Pestaña Pronosticadores (con N pronósticos reales si se logra el #4) o el README con la sección "Estado" | "Estado honesto: es testnet, la resolución la firma un operador y los pronosticadores reales recién empiezan: [N] personas ya sellaron pronósticos. Seguimos con entrevistas con quienes deciden." | "Hoy: [N] personas · Siguiente: 3 pilotos" |
| 2:52–3:00 | Pantalla final con enlaces | "praev: que quien acierta pueda demostrarlo, y que quien decide sepa a quién creerle. Pruébalo en praev.vercel.app." | `praev.vercel.app` · `github.com/devmondoss/praev` |

Reglas de edición:
- **Ningún plano estático de más de 5 s.** Cortes en cada cambio de pantalla; el cursor visible; acercar (zoom) a hashes y ✔.
- **Subtítulos incrustados** (el jurado puede verlo sin sonido).
- Si Freighter falla en la grabación, usar el Plan B: mostrar el pronóstico ya sellado con la wallet del equipo y su transacción (0:20 s).
- Medir el tiempo final: **2:55–3:00**; si pasa de 3:00, cortar el tramo 2:05–2:25 antes que cualquier parte de la demo.
- Reemplazar `[N]` por la cifra real el día de la entrega. Si N = 1 o 2, decirlo igual: "2 personas, y vamos a por 20".

---

## 6. Pitch de 60 segundos para el Demo Day (sáb 5 dic, 9:00, Lima)

Recordatorio: "Las presentaciones no se califican" y los puestos se definen solo con los entregables. Este pitch sirve para conectar, ganar una posible mención especial y dirigir a los jurados al video. Las bases dan 3 minutos; esta versión de 60 s se extiende a 3 minutos agregando una demo en vivo de 1:30 (pronosticar → `/verify`).

> **(0–10 s) Problema.** "Cada semana, tesorerías, importadoras, agricultores y armadores deciden con pronósticos que nadie comprueba después. Si el pronóstico falla, no pasa nada. Y quien sí acierta no tiene cómo demostrarlo."
>
> **(10–25 s) Solución.** "praev es una plataforma de pronósticos verificables para el Perú. Cada pregunta tiene una fuente oficial y una fecha, como el tipo de cambio del BCRP o la lluvia que mide el SENAMHI. Tú sellas tu pronóstico en Stellar antes del resultado. Cuando la fuente oficial publica el dato, se resuelve, y cualquiera puede verificar el resultado en su propio navegador, sin confiar en nosotros."
>
> **(25–40 s) Por qué Stellar y por qué no es una apuesta.** "Stellar es lo que hace creíble el historial: nadie puede editarlo ni nosotros. Y no es una apuesta: nadie pone dinero sobre un resultado, los pagos son de precio fijo y no dependen de acertar. Hoy hay 138 preguntas en 24 categorías, un contrato Soroban en testnet y pagos en XLM y USDC."
>
> **(40–52 s) Usuario y negocio.** "Quien decide recibe una probabilidad con razones de gente con historial verificable, antes del evento. Esa persona paga un precio fijo por pregunta; la capa pública es gratis. Hoy es una hipótesis y la validamos esta semana con tres entrevistas."
>
> **(52–60 s) Cierre.** "Que quien acierta pueda demostrarlo, y que quien decide sepa a quién creerle. praev.vercel.app. Gracias."

Preguntas probables del público y respuesta corta:
- *"¿Esto no es Polymarket?"* → "No. Aquí nadie pone dinero sobre el resultado. Lo que se premia es el historial verificable, no el dinero."
- *"¿Quién resuelve?"* → "Un operador con una fuente oficial pactada de antemano. Guarda los bytes exactos de la fuente y ancla su hash; cualquiera lo recalcula. Un comité y disputas son el siguiente paso."
- *"¿Quién paga?"* → "Quien decide, por pregunta. Hoy es hipótesis y la estamos probando."
- *"¿Por qué Stellar?"* → "Porque sin un registro público y neutral, el historial sería una base de datos que nosotros podríamos editar."

---

## 7. Notas sobre lo que NO pude comprobar

- No probé la firma con una wallet real ni los pagos; me baso en lo que dicen el README y las capturas.
- Las capturas son una primera visita en móvil/estrecho; no vi el sitio en pantalla ancha.
- No conozco el estado de ninguna entrevista ni conversación con clientes; no inventé ninguna.
- La mención de la Ley 31557 viene de una búsqueda pública (texto oficial en el Congreso y MINCETUR); el uso legal exacto para PRAEV debe validarlo un abogado.
- Los puntajes son estimaciones de este análisis, no del jurado real.

---

# Anexo B — Jurado técnico

# PRAEV · Evaluación técnica como jurado (Stellar Codember Perú 2026)

Revisado el vie 4 dic 2026, entre las 20:30 y las 21:00 (hora de Lima, UTC-5).

Fuentes revisadas:
- Clon público de `devmondoss/praev` en `main`, commit `ff5f93d`, que ya incluye el PR #1 de pagos y el PR #2 del catálogo.
- Producción en https://praev.vercel.app, solo con GET.
- Stellar Expert, Horizon testnet y Soroban RPC.
- Las evidencias anteriores en `/workspace/praev-review/`.

No escribí nada en la base de producción ni en la cadena, no hice push y no abrí PRs.

Alcance de esta evaluación: los criterios **Uso de Stellar** y **Funcionalidad y calidad técnica**, más todos los requisitos de elegibilidad y de entrega.

---

## 1. Lo que dicen las bases (citas textuales de `bases.md`)

### Elegibilidad (sección 3)
- "Personas mayores de 18 años, estudiantes o profesionales."
- "Equipos de 1 a 4 integrantes. Cada persona puede integrar un solo equipo."
- "Cada equipo debe contar con al menos un integrante peruano o residente en Perú. La organización validará esta condición antes de la premiación."
- "Cada integrante debe registrarse de forma individual e indicar su usuario de GitHub."
- "No pueden competir los organizadores (Ecosystem Leaders - Tier 4), jurados ni mentores de la buildathon."

### Temática (sección 5)
- "La temática es libre: cualquier proyecto que use Stellar para resolver un problema real."
- "No se aceptarán proyectos centrados en especulación con activos digitales, juegos de azar, esquemas de inversión con rendimientos prometidos ni lanzamiento de tokens con fines especulativos."

### Requisitos técnicos (sección 6)
- "El proyecto debe interactuar con la red Stellar en testnet: contrato inteligente en Soroban o uso de los SDK, RPC o Horizon de Stellar."
- "Debe estar desplegado en testnet. Se pedirá el ID del contrato o las direcciones utilizadas, con enlace a un explorador (por ejemplo, stellar.expert)."
- "El código debe estar en un repositorio público de GitHub con historial de commits durante el periodo de desarrollo."
- "Se permite usar librerías, plantillas y código abierto de terceros, así como código propio previo, siempre que se declare en el README. Solo se evaluará el trabajo realizado durante la buildathon."
- "No son elegibles los proyectos que hayan ganado premios en hackatones o buildathons anteriores, ni los que hayan recibido un Instaward o financiamiento del Stellar Community Fund (SCF). Un proyecto que participó antes sin ganar puede presentarse, declarando en el README el avance previo; solo se evaluará el trabajo nuevo."

### Entregables (sección 7)
- "Entrega única por equipo hasta el viernes 4 de diciembre, a las 11:59 p. m., en APEX."
- "Enlace al repositorio público de GitHub."
- "README con: problema que resuelve, solución, arquitectura, cómo ejecutarlo, ID del contrato o direcciones en testnet, integrantes y uso de IA o código previo."
- "Video demo de máximo 3 minutos (YouTube no listado, Google Drive o Loom con acceso abierto) que muestre el producto funcionando y explique el problema."
- "Enlace a la app desplegada, si aplica."
- "Checkpoint obligatorio: hasta el miércoles 25 de noviembre, a las 11:59 p. m., cada equipo debe registrar su repositorio en el Hub. Los equipos que no lo registren no podrán hacer la entrega final. Las entregas fuera de plazo o incompletas no serán evaluadas."

### Evaluación (sección 8)
- "Evaluará el repositorio, el despliegue en testnet y el video [...]"
- "El jurado puede declarar desierto un puesto si ningún proyecto cumple los requisitos mínimos."
- "El jurado no califica las presentaciones del Demo Day: los puestos se definen solo con la evaluación de los entregables."
- "Desempate: decisión del jurado."

| Criterio | Qué se evalúa | Peso |
|---|---|---|
| Uso de Stellar | "Qué tan bien aprovecha la red: contratos, pagos, activos y cuentas." | 25% |
| Funcionalidad y calidad técnica | "Que funcione en testnet, código ordenado y documentado." | 25% |
| Problema e impacto | "Relevancia del problema y claridad del usuario objetivo." | 20% |
| Innovación | "Originalidad de la propuesta o del enfoque." | 15% |
| Presentación y experiencia de usuario | "Claridad del video y facilidad de uso." | 15% |

Las bases dan los pesos, pero **no traen una escala numérica**. Por eso califico cada criterio de 0 a 10 y lo convierto a puntos ponderados.

### Propiedad intelectual (sección 12)
- "Recomendamos publicar el código con una licencia abierta (por ejemplo, MIT)." Es una recomendación, no una obligación.

### Causales de descalificación (sección 13, textual)
- "Plagio o presentar trabajo previo como si fuera nuevo sin declararlo."
- "Acoso, discriminación o cualquier conducta ofensiva."
- "Proyectos que incumplan la sección 5 o promuevan actividades ilegales."
- "Datos falsos en la inscripción."
- "Presentar un proyecto no elegible según la sección 6."

Las causales implícitas que dejan a un proyecto sin evaluar son estas:
- La entrega llega fuera de plazo o incompleta.
- El equipo no registró el repositorio en el checkpoint.

---

## 2. Checklist de requisitos

| # | Requisito | Estado | Evidencia |
|---|---|---|---|
| R1 | Repositorio público en GitHub | ✅ cumple | La API de GitHub devuelve `private: false` y `visibility: public`. El repo se creó el 25 nov a las 22:31 (Lima). |
| R2 | Historial de commits durante el periodo | ✅ cumple | Hay 85 commits entre el 25 nov y el 4 dic. El primero, `bc68cab`, es del 25 nov a las 22:47. Los commits se reparten en 8 días distintos, sin un volcado único. |
| R3 | Checkpoint del 25 nov a las 23:59 | 🟡 riesgo | El repo existía antes del cierre y el commit `297f119` dice "Mark Codember checkpoint as submitted", a las 22:51. Desde aquí no puedo comprobar el registro en el Hub. |
| R4 | Interactúa con Stellar testnet (Soroban, SDK, RPC u Horizon) | ✅ cumple | Contrato Soroban propio, `@stellar/stellar-sdk` 17.4, RPC y Horizon. `/api/v1/health` responde `network: testnet, rpc: ok`. |
| R5 | Desplegado en testnet, con ID y enlace a explorador | 🟡 cumple con un defecto | El contrato `CD6NN…KY5X` tiene 158 invocaciones, 157 eventos y 0 errores en Stellar Expert. El enlace del README a la tx de **subida** del contrato tiene un error de copia (`…63913cdbc8c66…`, 63 caracteres) y Horizon responde **400**. La tx correcta en `deployment.json` es `…63913cb2bc8c66…`, y esa sí existe con `successful: true`. |
| R6 | README: problema | ✅ cumple | Hay una sección "1. Problema" dentro del Lean Canvas. |
| R7 | README: solución | ✅ cumple | Secciones "4. Solución" y "Cómo funciona". |
| R8 | README: arquitectura | ✅ cumple | Hay un diagrama mermaid y una tabla por capa. |
| R9 | README: cómo ejecutarlo | ✅ cumple, con fricción | La sección "Ejecutar en local" existe. Para correrlo hace falta tu propia DATABASE_URL (Neon o Docker), Rust con `wasm32v1-none` y stellar-cli 30.0.1. Para escribir en la cadena hacen falta las llaves del operador. La lectura local sí es reproducible. |
| R10 | README: ID del contrato o direcciones | ✅ cumple | Aparecen el contrato, el wasm, las cuentas del curador, del resolvedor y del agente, y 10 transacciones enlazadas. |
| R11 | README: integrantes | ✅ cumple | Un solo integrante, `@devmondoss`. |
| R12 | README: uso de IA y código previo | 🟡 incompleto | Se declara Claude Code. **No se declara Cursor Agent**, aunque los commits `ff5f93d` (PR #2) tienen `Co-authored-by: Cursor Agent <cursoragent@cursor.com>` y los PR #1 y #2 los hicieron agentes en la nube. Un jurado que lea el `git log` lo ve. |
| R13 | Declaración de premios previos, SCF o Instaward | ❌ sin cerrar | El README, línea 21, dice: "**Premios y financiación previos:** pendiente de confirmación del titular…". Así se ve como un borrador. |
| R14 | Video de 3 minutos como máximo, con enlace abierto | ❌ no cumple, todavía | El README, línea 19, dice: "**Video demo (≤ 3 min):** pendiente." Sin video la entrega está **incompleta** y no se evalúa. |
| R15 | Enlace a la app desplegada | ✅ cumple | https://praev.vercel.app responde 200 y también figura como `homepage` del repo. |
| R16 | Entrega en APEX antes de las 23:59 del 4 dic | ❌ pendiente | Lo tiene que hacer el titular. |
| R17 | Licencia (recomendada) | ✅ cumple | El archivo `LICENSE` es MIT y GitHub lo detecta como `mit`. |
| R18 | Temática: no especulación ni juegos de azar (sec. 5) | 🟡 riesgo | El diseño cumple: el README dice "No es un mercado de predicción ni de apuestas: ningún dinero depende del resultado". Pero hay dos problemas. El catálogo en vivo incluye "¿El precio de XLM en dólares de CoinGecko del 7 dic 2026 será mayor que US$ 0,1025?". Y el pitch interno lo llama "mercado de predicciones". Si el video o la entrega en APEX usan esa palabra, el jurado puede leerlo como apuestas, y eso es causal de descalificación por la sec. 13. |
| R19 | Equipo: al menos un integrante peruano o residente | 🟡 sin evidencia en el repo | Se valida antes de premiar. Hay que tener el DNI o el carné listo. |
| R20 | Código previo o de terceros declarado | ✅ cumple | El README dice "No hay código previo" y trae una tabla de terceros (create-next-app, pglite, bindings). |
| R21 | Secretos en el repo | ✅ limpio | Revisé el árbol y todo el historial (`git log -p --all`). No hay claves `S…` de Stellar, ni `npg_`, ni claves reales de OpenRouter. Solo aparece una clave falsa de test (`sk-or-v1-abcdefghijklmnop1234`) y la contraseña local de ejemplo de `.env.example`. `/.env` devuelve 404 en producción. |

**Bloqueantes de hoy:** R14 (el video), R16 (el envío en APEX) y R13 (la línea "pendiente"). Sin los dos primeros la entrega **no se evalúa**.

---

## 3. Comprobaciones técnicas (evidencia)

| Pregunta | Resultado |
|---|---|
| ¿Pasan `npm ci`, lint, typecheck y tests? | ✅ Lint con exit 0, typecheck con exit 0 y **451 de 451 tests** en 47 archivos, en 77 s. Hay CI en GitHub (`ci.yml` corre lint, typecheck, test, bulk dry-run, build y `cargo test`). El estado del commit `main` es `success`. Los 26 tests de Rust pasan, según el log anterior; el contrato no cambió desde `9f4b382`, que es el commit desplegado según `deployment.json`. |
| ¿Stellar es esencial o decorativo? | **Esencial para la integridad.** En la cadena quedan cuatro cosas. (1) `create_question` guarda el hash de la spec, el resolvedor y los tiempos. (2) `submit_forecast` guarda solo el compromiso `SHA-256(tesis+sal)`, firmado por el maker, con `seq` que solo avanza y corte exacto en `closesAt`. (3) `resolve` e `invalidate` guardan el resultado más el `evidence_hash`, con firma exclusiva del resolvedor y estado final inmutable. (4) El contrato impide que el curador o el resolvedor pronostiquen. Los eventos son 148 `q_created`, 5 `resolved` y **solo 4 `forecast`**. La revelación de las tesis y la reputación viven en Postgres y se recalculan con los datos públicos. **Lo débil es el uso real:** 145 de las 148 preguntas tienen `sealedCount = 0`. |
| ¿La fuente del contrato está verificada o publicada? | 🟡 El código está en `contracts/praev-registry/src/lib.rs` (506 líneas, más 899 de tests) y el wasm desplegado (`6d63f179…bab0`) coincide con `deployment.json`. Pero Stellar Expert muestra **`validation.status: "unverified"`**: no hay atestación de build reproducible. |
| ¿Los pagos XLM y USDC están en vivo en producción? | 🟡 Solo el backend. Las rutas responden: `GET /api/v1/payments/<hash>` da 404 `PAYMENT_NOT_FOUND` o 400 `INVALID_INPUT`, y `/prepare` y `/submit` responden 405 a GET, así que existen. Faltan dos cosas. **No hay interfaz de pago** en `src/app` ni en `src/components`. Y **falta `PRAEV_TREASURY_ADDRESS`** en Vercel, así que un patrocinio en producción lanza `INTEGRITY_ERROR` y, según `http.ts:57`, eso es **HTTP 500**. La propina a un maker no depende de la tesorería. Las pruebas de pago son 5 tx exitosas en testnet del 4 dic, entre las 18:27 y las 18:28 (Lima), hechas con el script `payment:e2e` fuera de la base de producción. El README tiene además el placeholder `<HASH>` y una nota interna, "(sustituye el hash de evidencias-stellar.md)". |
| ¿Un jurado puede firmar con su wallet de punta a punta? | 🟡 **No está demostrado.** Stellar Wallets Kit 2.8 se carga con Varial (el nombre nuevo de Freighter; `FreighterModule` ahora es un alias deprecado), xBull, Albedo, LOBSTR, Hana y Rabet. También detecta la cuenta sin fondos y ofrece Friendbot. Pero `docs/08-quality/03-tests.md` deja **T25 = NOT RUN** ("ciclo real con wallet [...] pendiente") y el README lo reconoce en "Limitaciones". Todas las tesis selladas son de cuentas técnicas. Además, un jurado que busque "Freighter" en el modal ve "Varial". |
| ¿Lo desplegado coincide con `main`? | ✅ Probablemente sí. GitHub marca el estado `Vercel: success` sobre el commit `main` `ff5f93d`, y en producción ya están las rutas de pagos y las 11 categorías del catálogo. Los 23 archivos de UI que Anthony tiene sin commitear **no** están en producción. |
| ¿Hay errores o 500? | Todas las páginas y APIs que probé responden 200, 400, 404 o 405 sin errores 5xx: `/`, `/makers`, `/methodology`, `/proponer`, `/q/…`, `/verify/…`, `/api/v1/health`, `/questions`, `/proof` y `/makers`. El único 500 previsible es el del patrocinio sin tesorería. La portada pesa **1,19 MB de HTML**, con todas las preguntas embebidas; responde en unos 1,6 s. |
| ¿Hay datos de semilla o DEMO que parezcan falsos? | Hay 4 preguntas DEMO con fuente "Fixture praev" (`urn:praev:fixture:…`): 3 resueltas y 1 que **sigue OPEN aunque cerró el 30 nov**. Todas las tesis son de "cuentas técnicas del equipo". El rival de IA DEMO se llama "ficticio". `/api/v1/makers` devuelve `items: []` (minSample 20), así que **la página Makers está vacía**. Una pregunta usa "CoinGecko (referencia pública, no oficial)", lo que contradice el mensaje de que siempre resuelve una fuente oficial. |
| ¿Hay preguntas vencidas? | Sí, 5 siguen `OPEN` con `closesAt` en el pasado. Son la DEMO del 30 nov, el tipo de cambio BCRP del 3 y del 4 dic, y la lluvia de Chulucanas del 3 y del 4 dic. Dos de ellas ya tienen el periodo de observación cerrado y siguen sin resolver: el tipo de cambio del 3 dic y la lluvia del 3 dic. En total solo hay **5 resoluciones**, 2 LIVE y 3 DEMO, porque la resolución es manual desde la Mac del operador. |
| ¿Hay preguntas cuyo resultado ya se conoce? | 🟡 Dos casos. La de "TEU de Chancay en **octubre** 2026", que cierra hoy a las 23:00, pregunta por un dato de un mes ya pasado (sería un nowcast de la publicación). Y en la del REINFO, la URL de la fuente se titula "aprueban-ley-de-la-pequena-mineria-…-cierre-definitivo-del-reinfo…". Un jurado puede pensar que ya ocurrió. |
| ¿Se reproduce en local desde el README? | 🟡 La lectura, los tests y `cargo test` sí. Hace falta tu propia base, y el README no trae un `demo:seed` sin llaves ni una ruta "solo lectura contra producción". El README dice Playwright en "Stack", pero no hay tests de navegador (lo admite en "Limitaciones"). |
| Seguridad | Sin secretos (R21). `/operacion` da 404 en producción, bien. No hay CSP completa ni límite por IP; está documentado como decisión. |
| ¿El README está desactualizado? | Sí, en cuatro puntos que un jurado nota. "Más categorías de la taxonomía" figura como P1, cuando ya hay 11 categorías en vivo. "Limitaciones" dice "Fuentes: BCRP y SENAMHI", pero el catálogo cita más de 30 fuentes, 51 de ellas con resolución manual. Están el placeholder `<HASH>` y la tx de subida rota. Y quedan las dos líneas "pendiente". |

---

## 4. Puntajes (escala propia de 0 a 10 por criterio; las bases no fijan escala)

### Uso de Stellar (25%): **7 / 10, o sea 17,5 de 25 puntos**
Lo que suma:
- Un contrato Soroban **propio y con lógica real**: commit-reveal con orden de versiones, roles separados (curador, resolvedor, agente), corte por reloj del ledger, estados finales inmutables, `extend_ttl` y eventos.
- Las evidencias se anclan con un hash, y hay un verificador en el navegador que consulta el RPC sin confiar en el servidor.
- Hay pagos en XLM nativo y en USDC de Circle con trustline, y Horizon los confirma por monto, activo, destino y memo.
- Cada criterio de "contratos, pagos, activos y cuentas" tiene algo concreto.

Lo que resta:
- La actividad real en la cadena es mínima: 4 tesis y 5 resoluciones.
- Los pagos no se pueden usar desde la app (no hay UI y el patrocinio da 500).
- La firma con wallet real nunca se probó.
- El contrato figura como "unverified" en el explorador.
- La propuesta no usa anchors ni SEP (lo declara como futuro).

### Funcionalidad y calidad técnica (25%): **6,5 / 10, o sea 16,25 de 25 puntos**
Lo que suma:
- 451 tests en TS y 26 en Rust, CI en verde, lint y tipos limpios.
- La arquitectura es modular (`domain`, `server` y `app`).
- Documentación y ADRs muy extensos, y producción estable, sin 5xx.

Lo que resta:
- El ciclo humano principal (conectar la wallet, sellar, revelar y ver tu perfil) **no está demostrado de punta a punta**.
- Hay preguntas vencidas sin resolver y 145 de 148 sin tesis.
- La página Makers está vacía y los pagos no tienen UI.
- El README tiene enlaces rotos, placeholders y contradicciones.
- La resolución es manual.

**Total técnico estimado: 33,75 de 50 puntos.** Si corriges hoy los riesgos 1 a 6 de la lista de abajo, sube de forma realista a unos 39–41 de 50.

---

## 5. Lo que nos baja puntos o nos deja sin el 1er puesto (ordenado por impacto)

| # | Severidad | Problema | Evidencia | Arreglo concreto | Tiempo | Cuándo |
|---|---|---|---|---|---|---|
| 1 | 🔴 Bloqueante | No hay video, así que la entrega queda incompleta y "no será evaluada" | README, línea 19: "pendiente" | Grabar un video de 3 minutos como máximo (YouTube no listado o Loom abierto) que muestre: el problema → una pregunta LIVE → **sellar una tesis con una wallet real** → la tx en stellar.expert → `/verify` en verde. Pegar el enlace en el README y en APEX. | 60–90 min | antes de 23:59 hoy |
| 2 | 🔴 Bloqueante | Falta el envío en APEX | Bases, sec. 7 | Enviar el repo, el video y la app. Hacerlo antes de las 23:30 para tener margen. | 10 min | antes de 23:59 hoy |
| 3 | 🔴 Alta | Las líneas "pendiente" de premios previos, SCF o Instaward hacen que el README parezca un borrador, en una regla de elegibilidad | README, línea 21 | Reemplazar por una declaración firme: "Este proyecto no ganó premios previos ni recibió SCF ni Instaward." | 2 min | antes de 23:59 hoy |
| 4 | 🔴 Alta | La firma con wallet real nunca se probó (T25 NOT RUN), y el jurado verá que el ciclo humano no está demostrado | `03-tests.md` T25; 4 tesis en la cadena, todas técnicas | En la Mac: instalar Freighter (aparece como Varial) en testnet, fondear con Friendbot y sellar una tesis en una pregunta LIVE abierta. Guardar el hash, ponerlo en el README y actualizar T25 a PASS. Si falla, arreglarlo o no afirmarlo. Es el mismo clip del video. | 20–40 min | antes de 23:59 hoy |
| 5 | 🟠 Alta | Riesgo con la temática (sec. 5 y 13): "mercado de predicciones" y una pregunta sobre el precio de XLM pueden leerse como especulación o apuestas | El catálogo incluye la pregunta XLM y CoinGecko; el pitch dice "mercado de predicciones" | En el video y en APEX decir "mercado de **anticipación** sin apuestas: ningún dinero depende del resultado". Cancelar u ocultar la pregunta del precio de XLM con `cancel` del curador, o al menos no mostrarla. Pasa por la cadena y necesita tu OK. | 15 min | antes de 23:59 hoy |
| 6 | 🟠 Media-alta | Hay preguntas vencidas en `OPEN` y solo 2 resoluciones LIVE, y el jurado que abre "Por resolver" ve el sistema detenido | 5 OPEN con `closesAt` pasado; tipo de cambio y lluvia del 3 dic con la observación ya cerrada | Correr `npm run ops:daily` (o `question:resolve`) desde la Mac con `PRAEV_DB_HTTP=1`. Resolver el tipo de cambio del 3 y 4 dic y la lluvia del 3 y 4 dic, e invalidar o cancelar la DEMO del 30 nov. Repetirlo la mañana del 5 dic. | 20 min | antes de 23:59 hoy, y de nuevo antes del Demo Day |
| 7 | 🟠 Media | El patrocinio da 500 en producción y no hay UI de pago, así que el pago XLM/USDC "no funciona" para el jurado | `service.ts:285`, `http.ts:57`; sin componente de pago | (a) Crear la cuenta de tesorería en testnet (Friendbot más trustline USDC) y poner `PRAEV_TREASURY_ADDRESS` en Vercel, y redeploy. (b) Reemplazar `<HASH>` y la nota interna del README por una tx real de `payment:e2e` (ya existen 5, por ejemplo `ce299fe3…`). (c) Si sobra tiempo, un botón mínimo "Patrocinar 10 XLM / 1 USDC" o "Propina". (a) y (b) toman 20 min; (c) toma 2–3 h. | 20 min / 2–3 h | (a) y (b) antes de 23:59 hoy; (c) antes del Demo Day (no cuenta para el puntaje si se entrega después) |
| 8 | 🟠 Media | Enlace roto a la tx de subida del contrato: un jurado que verifica la cadena encuentra un 400 | README `b9e71322…63913cdbc8c66…` (63 caracteres) frente a `deployment.json` `…63913cb2bc8c66…` | Corregir el hash en `README.md:373` y en `docs/evidencias-stellar.md:81`. | 2 min | antes de 23:59 hoy |
| 9 | 🟡 Media | Faltan pruebas de uso real: 145 de 148 preguntas sin tesis y la página Makers vacía | `sealedCount`; `/api/v1/makers` → `items: []` | Conseguir que 3–5 personas reales sellen tesis en preguntas LIVE antes del cierre o del Demo Day. Bajar `minSample` en producción, o mostrar "aún sin muestra suficiente: así se verá" con la DEMO, para que Makers no se vea vacía. | 30–60 min | antes de 23:59 hoy (lo que se pueda); el resto, antes del Demo Day |
| 10 | 🟡 Media | El README se contradice o está desactualizado, y la IA no está declarada completa | "Más categorías" como P1; "Fuentes: BCRP y SENAMHI"; Playwright en Stack; Cursor Agent no declarado pese a los co-autores en el `git log` | Una pasada de 15 min: actualizar el MVP y las Limitaciones a "11 categorías, 148 preguntas, 51 de resolución manual"; quitar Playwright o marcarlo como no implementado; agregar en "Uso de IA": "Cursor (agentes en la nube) para los PR #1 de pagos y #2 de catálogo". | 15 min | antes de 23:59 hoy |
| 11 | 🟡 Baja-media | El contrato figura como "unverified" en Stellar Expert | API de Stellar Expert `validation.status` | Workflow de atestación (`stellar-expert/soroban-build-workflow`) y redeploy, o al menos documentar en el README cómo reproducir el wasm (`stellar contract build` → sha256). Redesplegar a esta hora es arriesgado. | 30–60 min | después (o solo la nota en el README hoy, 5 min) |
| 12 | 🟡 Baja | Hay preguntas cuyo resultado puede ya conocerse (Chancay octubre, REINFO) | Spec de Chancay; URL de la fuente de REINFO | Revisar las dos. Si el dato ya es público, cancelarlas con el curador antes del Demo Day (necesita tu OK porque escribe en la cadena). | 15 min | antes del Demo Day 5 dic 9:00 |
| 13 | 🟢 Baja | La portada pesa 1,19 MB de HTML (todas las preguntas embebidas) | `curl /` | Paginar o limitar el radar inicial a unas 20 preguntas. | 1 h | después |
| 14 | 🟢 Baja | No hay demo local sin llaves | README, "Ejecutar en local" | Agregar "modo solo lectura" o una DB con seed DEMO en Docker y documentarlo. | 1 h | después |

**Prioridad de aquí a las 23:59:** #3, #8 y #10 primero (cambios rápidos de README). Luego #4, con la tesis real grabada. Luego #6, resolver lo vencido. Luego #1 y #2, el video y APEX. Y por último #5 y #7a/b. #9 en paralelo, si hay alguien a quien pedírselo.

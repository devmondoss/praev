# Estado del proyecto y reparto de trabajo

**Estado:** Vigente · **Versión:** 1.2 · **Fecha:** 2026-12-02 (hora de Lima) · **Plan:** el desarrollo se cierra hoy (mié 2 dic), el jueves 3 se pule por la mañana y se entrega por la tarde-noche; el viernes 4 no se toca nada (plazo oficial: vie 4 dic, 23:59 PET).

El detalle de cada historia está en la columna *Estado* del [product backlog](07-product-backlog.md). Este documento resume el avance por bloque y separa lo que solo puede hacer el equipo de lo que avanza el agente de programación.

## 1. Objetivo de praev

**Anticipa lo que importa.** praev es un mercado de anticipación **sin apuestas**: personas reales (y un agente de IA como rival) pronostican preguntas atadas a decisiones, con sus fundamentos, y **sellan** su tesis en Stellar antes del cierre. Al cerrar, las tesis se revelan y se comprueban contra su compromiso; una **fuente oficial pactada de antemano** resuelve; y cada maker acumula un **historial verificable** (Brier, skill frente al ancla). Las APIs de datos solo resuelven; no deciden qué se pregunta. Lo que debe poder demostrar al jurado: *un tercero, sin confiar en praev, comprueba en la cadena qué se pronosticó, cuándo, quién lo firmó y cómo se resolvió* ([ADR-024](../10-decisions/01-adrs.md), [01-vision](../00-foundation/01-vision.md)).

## 2. Cómo vamos

**165 puntos en 51 historias** (estados al 2 dic): 107 hechos (65 %), 37 construidos y pendientes de una prueba manual o real, 16 parciales y 5 pendientes.

| Estado | Historias | Puntos |
|---|---:|---:|
| Hecha | 35 | 107 |
| En revisión (construida; falta una prueba manual o real) | 10 | 37 |
| Parcial | 4 | 16 |
| Pendiente | 2 | 5 |

### Bloque Stellar / Web3 — verde

| Pieza | Estado | Evidencia |
|---|---|---|
| Contrato Soroban `PraevRegistry` (Rust, SDK 30) | Hecho | `CD6NNKKS…KY5X` en testnet; 26 tests; crear, sellar, resolver, invalidar, cancelar, eventos y TTL |
| Compromisos sellados (hash de la tesis + sal; el contrato nunca ve la probabilidad) | Hecho | Sellados reales en testnet (cuentas técnicas) |
| Resolución con `evidence_hash` anclado | Hecho | Dos preguntas DEMO resueltas; `SHA-256(manifest)` = hash on-chain |
| Eventos → base de datos (`getEvents`, cursor, reloj de revelado) | Hecho | 17 eventos proyectados; releer todo es idempotente, 0 conflictos |
| Firma con wallet (Stellar Wallets Kit 2.8) | Construida, **sin probar con una extensión real** | Modal abre; servidor probado con una wallet simulada en testnet |
| Verificador en el navegador contra el contrato | Hecho | Recalcula hashes, regla y **bytes de la fuente**; probado con manipulaciones |
| Solo testnet; sin custodia, sin tokens propios, sin apuestas | Cumplido | mainnet bloqueado en UI, API y scripts |
| TTL del contrato (ADR-020) | Renovado el 3 dic hasta ~31 días | `npm run contract:extend`; opcional repetir antes de la entrega |

El 3 dic se resolvió la **primera pregunta LIVE con datos reales** (lluvia en Chulucanas del 2 dic, fuente SENAMHI → YES, total 109, 25 observaciones): el verificador del navegador la comprueba completa contra el contrato (spec, `evidence_hash`, regla y bytes de la fuente). No tenía tesis selladas, así que aún no puntúa a nadie. La del tipo de cambio del 2 dic quedó en espera porque el BCRP no había publicado el dato. Hay además preguntas LIVE abiertas hasta el 17 dic (tipo de cambio de Perú y lluvia en Chulucanas) y 3 tesis selladas en total.

### Backend — verde

Hecho: dominio y hashes, base con reglas en SQL, indexador (también se refresca al leer), API pública (preguntas, tesis, prueba, evidencia, makers), preparar/enviar/revelar firmas, propuestas del taker con firma de mensaje, resolución con manifest, ancla histórica de tipo de cambio **y de lluvia**, adaptadores de BCRP y SENAMHI con `fetch`, semilla DEMO, operación diaria con un comando, métricas del perfil (Brier, skill, acierto), pipeline del agente de IA con validación, cabeceras de seguridad, límites por cuenta y CI en GitHub (en verde). Falta: adaptadores de BCB y BCRA; calibración, frente al consenso, frente a la IA y P&L del perfil; CSP completa y límite por IP.

### Frontend — verde con pruebas pendientes

Hecho: sistema visual móvil (claro/oscuro, marco de 430 px), onboarding, Radar con datos reales, detalle de pregunta (serie oficial con el umbral, formulario con wallet, simulador de decisión, brief de la IA, tesis, prueba), verificador, Makers y perfil, **Proponer**, **Metodología**. Comprobado por script a 360 px y a ~200 % de zoom: ninguna ruta tiene desbordamiento horizontal. Falta: filtros del perfil y las pruebas **manuales** (wallet real, zoom y lector de pantalla en un dispositivo).

### Agente de IA — construido, falta la clave

Brief de evidencia y rival con validación estricta, revisión del operador y sellado con la cuenta `agent`, probados con un LLM falso y un `fetch` simulado. **La corrida real espera `OPENROUTER_API_KEY` y `OPENROUTER_MODEL`.** El rival de los DEMO sigue siendo ficticio y está etiquetado.

### Operación y entrega — amarillo

Ciclo real ejecutado y desplegado; README con la evidencia y la guía de makers escritos. Faltan: video de 3 min, entrega en APEX, makers reales, el hito de Stellar en el Hub, la matriz de pruebas documentada (HU-40) y las primeras resoluciones **LIVE** (llegan el 3 dic).

## 3. Qué hace el equipo (solo ustedes pueden)

Calendario: **hoy mié 2** = cierre del desarrollo y pruebas reales; **jue 3** = pulido por la mañana, video y entrega por la tarde-noche; **vie 4** = no se toca nada.

| # | Tarea | Por qué solo ustedes | Cuándo |
|---|---|---|---|
| 1 | **Firmar una tesis con una wallet real** en una pregunta LIVE abierta (o la DEMO `b19250ae-4ef0-462a-8f1f-80df85b31156`, hasta las 16:31 PET de hoy) con la wallet en Testnet y fondeada; probar también **Proponer** (`/proponer`), que firma un mensaje | Requiere una extensión instalada; decide si HU-30, 31, 32, 48 y 50 pasan a Hecha (caso T25) | **Hoy** |
| 2 | **Poner `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` en `.env.local`**; nunca en el chat ni en git | Es un secreto de su cuenta | Hoy |
| 3 | **Pedir el hito «Stellar testnet» en el Hub** | Es su cuenta del Hub | Hoy |
| 4 | **Invitar makers reales** (HU-51) con la [guía corta](../01-product/11-maker-guide.md) y pedirles una tesis antes de los cierres | Son sus contactos | Hoy |
| 5 | **Probar en el teléfono** (zoom 200 %, lector de pantalla) | Hace falta un dispositivo y una persona | Jue por la mañana |
| 6 | **Decidir** si se confirma el ADR-031 (tres agentes de proveedores distintos) | Es una decisión de producto | Jue por la mañana |
| 7 | **Grabar el video (≤ 3 min)** con la [lista](03-demo.md) y subirlo con enlace sin sesión | Es su cara y su cuenta | Jue |
| 8 | **Entregar en APEX** y confirmar la recepción (captura) | Es su cuenta; el agente no entrega | **Jue tarde-noche** |
| 9 | Dejar la máquina encendida con las llaves del keystore (`curator`, `resolver`, `agent`) hasta la entrega | Las llaves viven solo en su equipo | Hasta la entrega |

## 4. Qué avanza el agente

**Hecho (2 dic):** `ops:daily` (1 resolución DEMO y 14 preguntas LIVE publicadas hasta el 17 dic, así el Radar tiene preguntas abiertas durante la evaluación); TTL del contrato renovado; icono de evento y tarjeta destacada; tesis en tres fases; perfil con frente al consenso, frente a la IA, calibración (desde n ≥ 20) y filtro por tema; matriz de pruebas con su registro de ejecución (HU-40, T28 en clon limpio); lista de grabación y entrega; mensaje de venta; decisión documentada sobre CSP y límite por IP; push y despliegue en producción.

**Queda para el agente (depende de ustedes o de la fecha):**

| # | Tarea | Historias | Depende de |
|---|---|---|---|
| 1 | **Resolver las primeras preguntas LIVE** con `ops:daily` (la lluvia del 2 dic resuelve el 3 dic; el tipo de cambio cuando el BCRP publique) y anotar la evidencia | HU-24, HU-25, HU-40 | La fecha y las llaves en la máquina |
| 2 | **Brief y rival de IA reales** sobre las preguntas LIVE abiertas | HU-33, HU-34, HU-49 | La clave (tarea 2 del equipo) |
| 3 | **Revisión final y despliegue** del jueves: `ops:daily`, `contract:extend`, `/api/v1/health` y `/verify/<id>` en producción, clon limpio | HU-39, HU-40 | Que el pulido de la mañana esté cerrado |

**Fuera del MVP, por decisión:** adaptadores de Brasil y Argentina (HU-44/45: no hay fuente validada, no se inventa un endpoint), CSP completa y límite por IP (HU-39, ver [01-security](../08-quality/01-security.md)), P&L de decisión y filtro por horizonte en el perfil del servidor (HU-43/37, ver [07-reputation-screen](../01-product/07-reputation-screen.md)).

Lo que **no** haré sin pedírselo: entregar en APEX, pedir hitos en el Hub, invitar personas, poner claves o gastar nada fuera de testnet.

## 5. Riesgos que ya se materializaron o vigilar

- **Constancia en el Hub:** no hubo commits el 29 y el 30 nov, así que se perdieron esos dos días de constancia; desde el 1 dic hay commits diarios. Mantener al menos uno al día hasta el 4 dic.
- **Preguntas LIVE perdidas:** las del 30 nov y 1 dic cerraron sin publicarse. El primer resultado LIVE llegará el 3 dic.
- **Sin personas reales:** hoy todas las tesis son de cuentas técnicas. Es el mayor riesgo de demostración.
- **Firma real sin probar:** si la wallet falla, afecta a cinco historias (wallet, firma, estados, formulario y propuestas).
- **OpenRouter sin probar:** hay una corrida real del agente (`claude-sonnet-5-5`, entregada por el operador, ADR-040, 3 dic) con brief publicado y rival sellado en la pregunta `49184a6c…`; el formato exacto de la respuesta de OpenRouter se ajustará con la primera corrida con clave.
- **Fuente del BCRP inestable:** a veces añade un aviso HTML tras el JSON (el adaptador lo tolera) y publica el dato con un día de retraso.
- **Resolución manual por diseño:** depende de que el operador corra el comando; no hay cron porque las llaves viven solo en el keystore local.
- **Trabajo en paralelo:** otra sesión de agente edita el mismo repositorio; se commitea con rutas explícitas y se despliega desde una copia limpia.

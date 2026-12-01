# Estado del proyecto y reparto de trabajo

**Estado:** Vigente · **Versión:** 1.1 · **Fecha:** 2026-12-01 (noche, hora de Lima) · Quedan **3 días** para la entrega (vie 4 dic, 23:59 PET; meta interna: enviar antes de las 18:00).

El detalle de cada historia está en la columna *Estado* del [product backlog](07-product-backlog.md). Este documento resume el avance por bloque y separa lo que solo puede hacer el equipo de lo que avanza el agente de programación.

## 1. Objetivo de praev

**Anticipa lo que importa.** praev es un mercado de anticipación **sin apuestas**: personas reales (y un agente de IA como rival) pronostican preguntas atadas a decisiones, con sus fundamentos, y **sellan** su tesis en Stellar antes del cierre. Al cerrar, las tesis se revelan y se comprueban contra su compromiso; una **fuente oficial pactada de antemano** resuelve; y cada maker acumula un **historial verificable** (Brier, skill frente al ancla). Las APIs de datos solo resuelven; no deciden qué se pregunta. Lo que debe poder demostrar al jurado: *un tercero, sin confiar en praev, comprueba en la cadena qué se pronosticó, cuándo, quién lo firmó y cómo se resolvió* ([ADR-024](../10-decisions/01-adrs.md), [01-vision](../00-foundation/01-vision.md)).

## 2. Cómo vamos

**165 puntos en 51 historias:** 102 hechos (62 %), 32 construidos y pendientes de una prueba manual o real, 26 parciales y 5 pendientes.

| Estado | Historias | Puntos |
|---|---:|---:|
| Hecha | 34 | 102 |
| En revisión (construida; falta una prueba manual o real) | 9 | 32 |
| Parcial | 6 | 26 |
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
| TTL del contrato (ADR-020) | Renovado el 1 dic hasta ~31 días | `npm run contract:extend`; repetir el 4 dic |

En la cadena hay 12 preguntas: 2 DEMO resueltas, 2 DEMO abiertas y **8 LIVE abiertas** (4 de tipo de cambio de Perú y 4 de lluvia en Chulucanas, con ancla histórica); y 3 tesis selladas.

### Backend — verde

Hecho: dominio y hashes, base con reglas en SQL, indexador (también se refresca al leer), API pública (preguntas, tesis, prueba, evidencia, makers), preparar/enviar/revelar firmas, propuestas del taker con firma de mensaje, resolución con manifest, ancla histórica de tipo de cambio **y de lluvia**, adaptadores de BCRP y SENAMHI con `fetch`, semilla DEMO, operación diaria con un comando, métricas del perfil (Brier, skill, acierto), pipeline del agente de IA con validación, cabeceras de seguridad, límites por cuenta y CI en GitHub (en verde). Falta: adaptadores de BCB y BCRA; calibración, frente al consenso, frente a la IA y P&L del perfil; CSP completa y límite por IP.

### Frontend — verde con pruebas pendientes

Hecho: sistema visual móvil (claro/oscuro, marco de 430 px), onboarding, Radar con datos reales, detalle de pregunta (formulario con wallet, simulador de decisión, brief de la IA, tesis, prueba), verificador, Makers y perfil, **Proponer**, **Metodología**. Comprobado por script a 360 px y a ~200 % de zoom: ninguna ruta tiene desbordamiento horizontal. Falta: gráfico de la serie, filtros del perfil y las pruebas **manuales** (wallet real, zoom y lector de pantalla en un dispositivo).

### Agente de IA — construido, falta la clave

Brief de evidencia y rival con validación estricta, revisión del operador y sellado con la cuenta `agent`, probados con un LLM falso y un `fetch` simulado. **La corrida real espera `OPENROUTER_API_KEY` y `OPENROUTER_MODEL`.** El rival de los DEMO sigue siendo ficticio y está etiquetado.

### Operación y entrega — amarillo

Ciclo real ejecutado y desplegado; README con la evidencia y la guía de makers escritos. Faltan: video de 3 min, entrega en APEX, makers reales, el hito de Stellar en el Hub, la matriz de pruebas documentada (HU-40) y las primeras resoluciones **LIVE** (llegan el 3 dic).

## 3. Qué hace el equipo (solo ustedes pueden)

| # | Tarea | Por qué solo ustedes | Cuándo |
|---|---|---|---|
| 1 | **Probar la firma con una wallet real** en `/q/b19250ae-4ef0-462a-8f1f-80df85b31156` (DEMO abierta hasta el 2 dic 16:31 PET) con la wallet en Testnet y fondeada; y probar **Proponer** (`/proponer`), que firma un mensaje | Requiere una extensión instalada; decide si HU-30, 31, 32, 48 y 50 pasan a Hecha | Hoy |
| 2 | **Poner `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` en `.env.local`** (modelo con salidas estructuradas); nunca en el chat ni en git | Es un secreto de su cuenta | Hoy o mañana a primera hora |
| 3 | **Pedir el hito «Stellar testnet» en el Hub** | Es su cuenta del Hub; el contrato ya está desplegado y verificado | Hoy |
| 4 | **Probar en el teléfono** zoom 200 % y lector de pantalla (HU-26) | Hace falta un dispositivo y una persona | Mañana |
| 5 | **Invitar makers reales** (HU-51) con la [guía corta](../01-product/11-maker-guide.md) y pedirles una tesis antes de los cierres | Son sus contactos; sin personas no hay perfil ni consenso reales | Desde hoy |
| 6 | **Decidir** si se confirma el ADR-031 (tres agentes de proveedores distintos) y si el onboarding queda como está | Son decisiones de producto | Mañana |
| 7 | **Grabar el video (≤ 3 min)** y subirlo (enlace sin sesión) | Es su cara y su cuenta; el guion lo preparo yo | Jue 3 dic |
| 8 | **Entregar en APEX** antes de las 18:00 PET del vie 4 dic y confirmar la recepción | Es su cuenta; yo no entrego | Vie 4 dic |
| 9 | Dejar la máquina encendida con las llaves del keystore (`curator`, `resolver`, `agent`) para que se pueda firmar | Las llaves viven solo en su equipo | Hasta la entrega |

## 4. Qué avanza el agente

**Ya hecho hoy:** operación diaria (`ops:daily`), lluvia LIVE con ancla, Metodología, README con evidencia y guía de makers, Proponer con revisión por CLI, simulador de decisión y Decision Register, pipeline del agente, seguridad básica y CI, evidencia por API y verificador ampliado, renovación del TTL.

**Lo que sigue (en este orden):**

| # | Tarea | Historias | Depende de |
|---|---|---|---|
| 1 | **Resolver lo vencido y publicar por delante** cada día (`ops:daily`); la primera resolución LIVE es la pregunta del 2 dic desde el 3 dic | HU-24, HU-25 | Las llaves en la máquina |
| 2 | **Brief y rival de IA reales** sobre las preguntas LIVE abiertas | HU-33, HU-34, HU-49 | La clave (tarea 2 del equipo) |
| 3 | **Perfil completo:** calibración, frente al consenso, frente a la IA, P&L, filtros; gráfico de la serie en el detalle | HU-43, HU-37, HU-28 | Datos resueltos para que tengan sentido |
| 4 | **Matriz de pruebas documentada y E2E** del ciclo real, con la evidencia de las resoluciones LIVE | HU-40 | Primeras resoluciones LIVE |
| 5 | **Adaptadores de Brasil y Argentina** y sus preguntas (solo si sobra tiempo; BR y AR ya tienen GO) | HU-44, HU-45 | Nada |
| 6 | **Guion del video** de 3 minutos y checklist final de entrega | HU-42 | Nada |
| 7 | **CSP completa** y límite por IP | HU-39 | Nada |
| 8 | Renovar el TTL otra vez el 4 dic y comprobar producción | ADR-020 | Las llaves en la máquina |

Lo que **no** haré sin pedírselo: entregar en APEX, pedir hitos en el Hub, invitar personas, poner claves o gastar nada fuera de testnet.

## 5. Riesgos que ya se materializaron o vigilar

- **Constancia en el Hub:** no hubo commits el 29 y el 30 nov, así que se perdieron esos dos días de constancia; desde el 1 dic hay commits diarios. Mantener al menos uno al día hasta el 4 dic.
- **Preguntas LIVE perdidas:** las del 30 nov y 1 dic cerraron sin publicarse. El primer resultado LIVE llegará el 3 dic.
- **Sin personas reales:** hoy todas las tesis son de cuentas técnicas. Es el mayor riesgo de demostración.
- **Firma real sin probar:** si la wallet falla, afecta a cinco historias (wallet, firma, estados, formulario y propuestas).
- **LLM real sin probar:** la validación está probada con un LLM falso; el formato exacto de la respuesta de OpenRouter se ajustará con la primera corrida real.
- **Fuente del BCRP inestable:** a veces añade un aviso HTML tras el JSON (el adaptador lo tolera) y publica el dato con un día de retraso.
- **Resolución manual por diseño:** depende de que el operador corra el comando; no hay cron porque las llaves viven solo en el keystore local.
- **Trabajo en paralelo:** otra sesión de agente edita el mismo repositorio; se commitea con rutas explícitas y se despliega desde una copia limpia.

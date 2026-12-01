# Estado del proyecto y reparto de trabajo

**Estado:** Vigente · **Versión:** 1.0 · **Fecha:** 2026-12-01 (tarde, hora de Lima) · Quedan **3 días y medio** para la entrega (vie 4 dic, 23:59 PET; meta interna: enviar antes de las 18:00).

El detalle de cada historia está en la columna *Estado* del [product backlog](07-product-backlog.md). Este documento resume el avance por bloque y separa lo que solo puede hacer el equipo de lo que avanza el agente de programación.

## 1. Objetivo de praev

**Anticipa lo que importa.** praev es un mercado de anticipación **sin apuestas**: personas reales (y un agente de IA como rival) pronostican preguntas atadas a decisiones, con sus fundamentos, y **sellan** su tesis en Stellar antes del cierre. Al cerrar, las tesis se revelan y se comprueban contra su compromiso; una **fuente oficial pactada de antemano** resuelve; y cada maker acumula un **historial verificable** (Brier, skill frente al ancla). Las APIs de datos solo resuelven; no deciden qué se pregunta. Lo que debe poder demostrar al jurado: *un tercero, sin confiar en praev, comprueba en la cadena qué se pronosticó, cuándo, quién lo firmó y cómo se resolvió* ([ADR-024](../10-decisions/01-adrs.md), [01-vision](../00-foundation/01-vision.md)).

## 2. Cómo vamos

**165 puntos en 51 historias:** 81 hechas (49 %), 18 construidas pendientes de una prueba manual, 31 parciales, 3 en curso, 11 bloqueadas por la clave del LLM y 21 pendientes.

| Estado | Historias | Puntos |
|---|---:|---:|
| Hecha | 25 | 81 |
| En revisión (construida; falta prueba manual) | 5 | 18 |
| Parcial | 8 | 31 |
| En curso | 1 | 3 |
| Bloqueada (clave de OpenRouter) | 3 | 11 |
| Pendiente | 9 | 21 |

### Bloque Stellar / Web3 — verde

| Pieza | Estado | Evidencia |
|---|---|---|
| Contrato Soroban `PraevRegistry` (Rust, SDK 30) | Hecho | `CD6NNKKS…KY5X` en testnet; 26 tests; crear, sellar, resolver, invalidar, cancelar, eventos y TTL |
| Compromisos sellados (hash de la tesis + sal; el contrato nunca ve la probabilidad) | Hecho | Sellados reales en testnet (cuentas técnicas) |
| Resolución con `evidence_hash` anclado | Hecho | Una pregunta DEMO resuelta YES; `SHA-256(manifest)` = hash on-chain |
| Eventos → base de datos (`getEvents`, cursor, reloj de revelado) | Hecho | 10 eventos proyectados; releer todo es idempotente, 0 conflictos |
| Firma con wallet (Stellar Wallets Kit 2.8) | Construida, **sin probar con una extensión real** | Modal abre; servidor probado con una wallet simulada en testnet |
| Verificador en el navegador contra el contrato | Hecho | 12 comprobaciones sobre el ciclo real |
| Solo testnet; sin custodia, sin tokens propios, sin apuestas | Cumplido | mainnet bloqueado en UI, API y scripts |
| Renovar TTL del contrato (ADR-020) | **Pendiente 4 dic** | — |

En la cadena hay hoy 6 preguntas (1 resuelta, 5 abiertas: 3 LIVE y 2 DEMO) y 3 tesis selladas.

### Backend — mayormente verde

Hecho: dominio y hashes, base con reglas en SQL, indexador, API pública (preguntas, tesis, prueba, makers), preparar/enviar/revelar firmas, resolución con manifest, ancla histórica de tipo de cambio, semilla DEMO, métricas del perfil (Brier, skill, acierto). Falta: adaptadores de SENAMHI (fetch), BCB y BCRA; endpoints de evidencia; calibración, frente al consenso, frente a la IA y P&L del perfil; límites de tasa y cabeceras de seguridad; CI en GitHub.

### Frontend — amarillo

Hecho: sistema visual móvil (claro/oscuro, marco de 430 px), onboarding, Radar con datos reales, detalle de pregunta, formulario de tesis con wallet, verificador, Makers y perfil. Falta: Metodología (placeholder), Proponer (placeholder), gráfico de la serie, brief, simulador de decisión, filtros del perfil, y las pruebas manuales (360 px, zoom 200 %, lector de pantalla, wallet real).

### Agente de IA — rojo (bloqueado)

Nada hecho: brief de evidencia y rival real dependen de `OPENROUTER_API_KEY`. El rival de los DEMO es ficticio y está etiquetado.

### Operación y entrega — amarillo

Ciclo real ejecutado y desplegado. Faltan: lluvia LIVE, README final con evidencia, video de 3 min, entrega en APEX, makers reales y el hito de Stellar en el Hub.

## 3. Qué hace el equipo (solo ustedes pueden)

| # | Tarea | Por qué solo ustedes | Cuándo |
|---|---|---|---|
| 1 | **Probar la firma con una wallet real** en `/q/b19250ae-4ef0-462a-8f1f-80df85b31156` (DEMO abierta hasta el 2 dic 16:31 PET) con la wallet en Testnet y fondeada | Requiere una extensión instalada; decide si HU-30, 31, 32 y 48 pasan a Hecha | Hoy |
| 2 | **Poner `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` en `.env.local`** (modelo con salidas estructuradas); nunca en el chat ni en git | Es un secreto de su cuenta | Hoy o mañana a primera hora |
| 3 | **Pedir el hito «Stellar testnet» en el Hub** | Es su cuenta del Hub; el contrato ya está desplegado y verificado | Hoy |
| 4 | **Probar en el teléfono** 360 px, zoom 200 % y lector de pantalla (HU-26) | Hace falta un dispositivo y una persona | Mañana |
| 5 | **Invitar makers reales** (HU-51) y pedirles una tesis antes de los cierres | Son sus contactos; sin personas no hay perfil ni consenso reales | Desde hoy |
| 6 | **Decidir** si se confirma el ADR-031 (tres agentes de proveedores distintos) y si el onboarding queda como está | Son decisiones de producto | Mañana |
| 7 | **Grabar el video (≤ 3 min)** y subirlo (enlace sin sesión) | Es su cara y su cuenta; el guion lo preparo yo | Jue 3 dic |
| 8 | **Entregar en APEX** antes de las 18:00 PET del vie 4 dic y confirmar la recepción | Es su cuenta; yo no entrego | Vie 4 dic |
| 9 | Dejar la máquina encendida con las llaves del keystore (`curator`, `resolver`, `agent`) para que pueda firmar resoluciones | Las llaves viven solo en su equipo | Hasta la entrega |

## 4. Qué avanza el agente (con lo que ya tiene)

Orden sugerido, de más a menos urgente:

| # | Tarea | Historias | Depende de |
|---|---|---|---|
| 1 | **Operación diaria con un solo comando** (`ops:daily`): publicar la siguiente pregunta de tipo de cambio con su ancla y resolver las vencidas. Empezar con la del 2 dic, que se resuelve desde el 3 dic cuando el BCRP publique | HU-25, HU-24 | Nada |
| 2 | **Lluvia LIVE:** fetch de SENAMHI, plantilla de estación y publicación con ancla | HU-44, HU-46, HU-25 | Nada |
| 3 | **Metodología** y **README final** con la evidencia (hashes, txs, comandos), más la guía corta para makers invitados | HU-29, HU-41, HU-51 | Nada |
| 4 | **Proponer** (propuesta firmada con la wallet, revisión por CLI) y el **simulador de umbral** con el Decision Register local | HU-50, HU-11, HU-35, HU-36 | Nada |
| 5 | **Pipeline del agente** con un LLM falso hasta que llegue la clave; con la clave, brief y rival reales | HU-33, HU-34, HU-49 | La clave (tarea 2 del equipo) para el modo real |
| 6 | **Perfil completo:** calibración, frente al consenso, frente a la IA, P&L, filtros; gráfico de la serie en el detalle; endpoints de evidencia | HU-43, HU-37, HU-28, HU-21 | Nada |
| 7 | **Seguridad y calidad:** límites de tasa, cabeceras, CI en GitHub, matriz de pruebas y E2E documentado | HU-39, HU-40, HU-06 | Nada |
| 8 | **Adaptadores de Brasil y Argentina** y sus preguntas (solo si sobra tiempo; BR y AR ya tienen GO) | HU-44, HU-45 | Nada |
| 9 | Renovar el TTL del contrato y la instancia el 4 dic | ADR-020 | Las llaves del equipo en la máquina |
| 10 | Guion del video de 3 minutos | HU-42 | Nada |

Lo que **no** haré sin pedírselo: entregar en APEX, pedir hitos en el Hub, invitar personas, poner claves o gastar nada fuera de testnet.

## 5. Riesgos que ya se materializaron o vigilar

- **Constancia en el Hub:** no hubo commits el 29 y el 30 nov, así que se perdieron esos dos días de constancia; desde el 1 dic hay commits diarios. Mantener al menos uno al día hasta el 4 dic.
- **Preguntas LIVE perdidas:** las del 30 nov y 1 dic cerraron sin publicarse. El primer resultado LIVE llegará el 3 dic (pregunta del 2 dic).
- **Sin personas reales:** hoy todas las tesis son de cuentas técnicas. Es el mayor riesgo de demostración.
- **Firma real sin probar:** si la wallet falla, afecta a cuatro historias.
- **Fuente del BCRP inestable:** a veces añade un aviso HTML tras el JSON (el adaptador ya lo tolera) y publica el dato con un día de retraso.
- **Resolución manual por diseño:** depende de que el operador corra el comando; no hay cron porque las llaves viven solo en el keystore local.
- **Trabajo en paralelo:** otra sesión de agente edita el mismo repositorio; se commitea con rutas explícitas y se despliega desde una copia limpia.

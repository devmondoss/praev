# Plan de postulación a Instawards (convocatoria de diciembre)

> **Actualización 7 dic, 15:00 (Lima), tras leer el formulario real:** el formulario ([BAF](https://www.thebafnetwork.com/stellar/instawards/baf)) exige **todo en inglés**, un **SOW en archivo** y **máximo 3 entregables**. Por eso los §2 y §4 de abajo quedan como borrador de trabajo en español. Lo que se envía está en `INSTAWARDS_SOW_praev.docx` (SOW) e `INSTAWARDS_FORM_EN.md` (respuestas campo por campo). El diseño técnico del §3 sigue vigente.

**Cierre del formulario:** martes 8 dic, 12:59 a.m. (hora Perú), es decir, esta misma noche.
**Monto:** hasta US$5.000 en XLM, sprint de 30 días, Testnet.
**Fuentes:** correo de Stellar Build y [reglas oficiales de Instawards](https://stellar.gitbook.io/scf-handbook/scf-awards/instawards/official-rules.md).

Este documento no es una especificación del producto. Es material de trabajo para la postulación. No toca el código del repo.

---

## 0. Qué está verificado y qué no

| Afirmación | Estado |
|---|---|
| El compromiso actual es `SHA256(JSON canónico)` y **el contrato no puede recalcularlo** | Verificado en `docs/06-stellar/04-hashes.md` ("El contrato no recalcula JSON") |
| Un compromiso v2 de ancho fijo **sí se puede verificar dentro de Soroban**, con revelación y Brier on-chain | **Prototipado y probado** en copia aparte: 28 de 28 tests (26 existentes + 2 nuevos). Incluye el caso del doc de reputación (p=0,7, y=1 → pérdida 9.000.000 = Brier 0,09) y un test anti-copia |
| El prototipo está en el repo | **No.** Está en el scratchpad de esta sesión. Si lo quieres como evidencia, hay que moverlo a una rama |
| Comité M de N, ventana de disputa y rotación de curador | **Diseño, no prototipado** |
| Curador como cuenta multifirma clásica funciona con `require_auth` | **Por validar** con una tx en testnet al inicio del sprint |
| El repo es público | Verificado: `github.com/devmondoss/praev`, PUBLIC |
| T25 (wallet real de punta a punta) | **NOT RUN**. Se declara tal cual |

## 1. Estrategia: cómo evitar el rechazo

Los criterios del correo vienen de rechazos pasados. Cada uno tiene su respuesta:

| Riesgo | Respuesta de la propuesta |
|---|---|
| **"Solo usa Stellar para guardar datos"** (zona prohibida). El contrato v1 hoy guarda hashes y tiempos | El sprint **no financia lo ya hecho**. Financia lógica nueva y propia en Soroban: verificar la revelación, calcular el Brier y arbitrar la resolución dentro del contrato |
| **"Parece apuestas"** | La primera línea lo niega: nadie pone dinero sobre el resultado y ningún pago depende de quién acierte |
| **Pagos a usuarios / reparto** | Los pagos de patrocinio y propina de praev **no están en el alcance ni en el presupuesto**. No se menciona el reparto por reputación (P1) |
| **Servicios externos como núcleo** | Supabase, Vercel y OpenRouter se presentan como proveedores intercambiables. El núcleo es el contrato |
| **Seguridad de llaves** | Sección propia con roles, umbrales y escenarios de compromiso (ver §3.4) |
| **Mainnet en el presupuesto** | No hay ningún costo de Mainnet. Se explica en la visión quién lo usaría y qué falta |

**Mensaje central:** hoy praev promete que cualquiera puede verificar el historial de un pronosticador sin confiar en praev, pero ese cálculo ocurre fuera de la cadena. El sprint lo mueve al contrato: la reputación pasa a ser un dato del ledger, no un cálculo del servidor.

## 2. Alcance del sprint (30 días)

Un solo desarrollador. Se priorizan los entregables 1 y 2, que ya tienen diseño probado. El 3 es el de más riesgo y el primero que se recortaría.

| # | Entregable | Evidencia (explorador de Testnet y repo público) | Monto* |
|---|---|---|---|
| 0 | **ADR de compromiso v2** y de la política de comité. Va primero, porque cambia la semántica de ADR-026 | ADR en `docs/10-decisions`, vector fijo de prueba | incluido en 1 |
| 1 | **Contrato v2: revelación verificada** (`reveal`). Tras el cierre recalcula el compromiso y rechaza si no coincide | Tests Rust, tx `reveal` OK y tx de rechazo, contrato v2 desplegado | US$1.400 |
| 2 | **Brier y perfil on-chain** (`score`, `get_profile`). Pérdida en enteros, acumulado por cuenta y por modo (LIVE y DEMO no se mezclan), sin doble conteo | Tests con los ejemplos del doc de reputación, tx, lectura pública del perfil | US$1.100 |
| 3 | **Resolución por comité M de N** con ventana de disputa y cambio de curador con retardo | Tests de autorización negativos, ciclo completo en testnet | US$1.500 |
| 4 | **Integración y T25**: cliente, verificador público y UI adaptados a v2, y ciclo real con dos wallets | Registro de T25 con fecha y commit, tx, video corto | US$700 |
| 5 | **Infraestructura y documentación durante el sprint** | Planes o facturas | US$300 |
| | **Total** | | **US$5.000** |

\* Son marcadores que suman US$5.000. Los montos reales los defines tú según tus horas y tu tarifa. No incluyen premios, pagos a usuarios, marketing ni costos de Mainnet.

**Consecuencia de v2 que hay que decir en la propuesta:** el contrato actual no tiene función de actualización, así que v2 es un **contrato nuevo**. Las 35 transacciones del v1 se conservan como historial. La migración del catálogo y la proyección a la base entran en el entregable 4.

## 3. Diseño técnico

### 3.1 Compromiso v2

```
commitment = SHA256( "praev.commit.v2" || question_id(32) || xdr(forecaster)
                     || seq(u32 big-endian) || probability_bps(u32 big-endian)
                     || thesis_hash(32) || salt(32) )
```

- `thesis_hash` sigue siendo `SHA256` del JSON canónico completo (razones, factores, evidencia). El texto sigue fuera de la cadena, como hoy.
- Lo que cambia es que la probabilidad y la sal entran en una preimagen de ancho fijo, que Soroban sí puede reconstruir.
- Incluir la cuenta del autor impide que alguien copie el compromiso de otro y lo reclame cuando se revele la sal. El prototipo lo prueba (`copycat_cannot_reuse_a_commitment`).

### 3.2 `reveal`

- Lo firma el autor. Solo se permite desde `closes_at` hasta `resolve_by`.
- Solo la **última** versión sellada (`seq` igual a `get_latest_seq`), una sola vez.
- Rechaza una probabilidad fuera de 0 a 10.000 puntos base y cualquier compromiso que no coincida.
- **Costo de privacidad, para decirlo en la propuesta:** al revelar, la probabilidad y la sal quedan públicas en la cadena. Es lo previsto en el producto, que revela al cierre. El texto de las razones sigue fuera de la cadena y solo se publica su hash.

### 3.3 `score` y perfil

- Cualquiera puede llamarlo tras la resolución. Pérdida = `(p − 10000·y)²`, de 0 a 1e8. Brier = `suma / (n · 1e8)`.
- No puntúan las preguntas INVALID, CANCELLED, ni los compromisos que nunca se revelaron. Coincide con `docs/04-domain/10-reputation.md`.
- Pendiente de diseño, para no ocultar la selección de lo que se revela: contador de compromisos sin revelar por cuenta. El número de compromisos ya es público, así que un compromiso ocultado se nota.

### 3.4 Seguridad y llaves (el punto que más piden)

| Rol | Hoy | En el sprint |
|---|---|---|
| Curador | Una llave en el keystore local | Cuenta multifirma 2 de 3 (por validar en testnet), con cambio de curador en dos pasos y retardo de 48 h |
| Resolvedor | Una llave por pregunta | Comité de 3 llaves, umbral 2, ventana de disputa antes de cerrar |
| Agente de IA | Su propia cuenta | Solo puede pronosticar. Nunca resuelve ni crea preguntas |
| Actualización del contrato | v1 no tiene función de upgrade | Igual: no hay llave de actualización |

**Escenarios:**
- Se compromete **una** llave del comité: no puede cerrar sola.
- Se compromete la del curador: puede crear preguntas, pero no puede cambiar pronósticos sellados ni resultados.
- Sin quórum del comité antes de `resolve_by`: la pregunta pasa a INVÁLIDA y no se puntúa.
- Se mantiene la separación de roles que ya existe: nadie del comité puede pronosticar en esa pregunta.
- Ninguna lógica tributaria ni regulatoria dentro del contrato.

## 4. Texto para el formulario

Está en español. Si el formulario o Stellar Raven lo prefieren en inglés, se traduce.

**Nombre:** praev

**Resumen (1 párrafo):** praev sella en Stellar los pronósticos de personas antes de que ocurra un hecho y los puntúa contra una fuente oficial pactada de antemano, para que cualquiera pueda comprobar a quién creerle y en qué, sin confiar en praev. No hay apuestas: nadie pone dinero sobre el resultado y ningún pago depende de quién acierte. Hoy el contrato Soroban guarda compromisos y la verificación del puntaje ocurre fuera de la cadena. Este sprint mueve esa verificación al contrato.

**Qué ya existe (hecho antes de este sprint):** contrato `PraevRegistry` en Testnet (`CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X`) con 35 transacciones documentadas, 148 preguntas con fuentes oficiales peruanas, verificador público que recalcula hashes en el navegador y un rival de IA que sella con su propia cuenta. Repositorio público: github.com/devmondoss/praev.

**Lo que no está probado (lo declaramos):** la firma con una wallet real de punta a punta (caso T25, NOT RUN). Los pronósticos sellados hasta hoy son de cuentas técnicas del equipo, no de personas reales.

**Alcance de 30 días:** la tabla del §2 (entregables 1 a 4), con ADR primero.

**Por qué Stellar es el núcleo:** la promesa de praev es que el historial de quien pronostica es verificable por un tercero, que nadie puede cambiar un pronóstico sellado y que el historial pertenece a su autor. Con este sprint, la revelación, el Brier y la resolución se ejecutan y se guardan dentro del contrato. Sin Stellar, praev sería una base de datos con firmas. Base de datos, hosting y LLM son proveedores intercambiables.

**Presupuesto:** la tabla del §2. Solo horas de desarrollo e infraestructura.

**Seguridad:** la tabla y los escenarios del §3.4.

**Visión (no financiada por este sprint):** quien debe decidir antes de que algo ocurra (por ejemplo, alguien que paga en dólares la próxima semana) y quien sabe anticipar y quiere demostrarlo. Para producción faltan auditoría externa, pronosticadores reales, fuentes con comité propio y Mainnet.

**Datos técnicos:** repositorio `github.com/devmondoss/praev`; wallet del equipo `<la defines tú>`.

## 5. Preguntas que probablemente haga el revisor

| Pregunta | Respuesta honesta |
|---|---|
| ¿No es un mercado de predicción? | No. No hay posiciones, fondos en juego ni pagos que dependan del resultado |
| ¿Por qué el comité es de 3 y no descentralizado? | Es un primer paso con umbral y disputa. La descentralización mayor es P1 y se declara así |
| ¿Quién lo va a usar? | Hoy nadie real: las cuentas selladas son técnicas. Por eso T25 y la prueba con personas forman parte del sprint |
| ¿Un solo desarrollador alcanza para 30 días? | El 1 y el 2 ya tienen diseño probado. El 3 es el recorte previsto si el tiempo no alcanza |
| ¿Qué pasa si se compromete una llave? | Ver §3.4 |

## 6. Cronograma de esta noche

Hora local de Perú. Hoy son las 14:49 o más tarde. El cierre es a las 00:59.

| Hora | Acción |
|---|---|
| Ya | Escribir al Chapter Lead o ambassador: pedir el enlace exacto, confirmar el cierre y preguntar si ven problema con v2 siendo un contrato nuevo. Las reglas piden **nombrar al Chapter Lead que ayudó** |
| 15:30 | Decidir montos reales, wallet del equipo y si aceptas 30 días de trabajo solo |
| 17:00 | Pasar el texto del §4 por Stellar Raven y aplicar los ajustes |
| 18:30 | Llenar el formulario con el texto final |
| 20:00 | Revisar los enlaces: repo público, contrato en el explorador, README |
| 21:00 | **Enviar.** Guardar captura o correo de confirmación |
| 21:00 a 00:59 | Colchón. No envíes cerca del cierre |

KYC: las reglas lo exigen antes del desembolso, no para postular. Aun así, ten a mano en stellar.org/bd-kyc lo que piden.

## 7. Checklist antes de enviar

- [ ] La wallet del equipo está elegida: una dirección tuya que exista en Mainnet (el premio se paga en XLM).
- [ ] Los montos suman ≤ US$5.000 y no incluyen premios, pagos a usuarios, marketing ni Mainnet.
- [ ] El texto dice que T25 no se ha corrido y que los pronósticos sellados son de cuentas técnicas.
- [ ] El texto **no** afirma que el comité, la multifirma o `reveal` ya están hechos. Son el sprint.
- [ ] El repositorio es público y el README abre bien.
- [ ] Está nombrado el Chapter Lead que ayudó.
- [ ] La línea del README "Premios y financiación previos: ninguno" sigue siendo cierta hasta recibir un desembolso.
- [ ] Se pasó por Stellar Raven.

# Ideas para el modelo de negocio (hipótesis)

**Estado:** Hipótesis futura, no backlog P0 · **Versión:** 1.0 · **Fecha:** 2026-12-07

Reúne ideas del titular (conversación del 7 dic 2026) para perfilar el modelo de negocio después de la buildathon. **Nada de esto está implementado ni decidido.** No cambia reglas, pagos ni lo que se sella. Cualquier punto que altere la semántica vigente (por ejemplo, el monto elegido por el cliente o los mensajes privados) necesita un ADR antes de programarse, y primero evidencia de compradores reales. Complementa [05-business](05-business.md), [08-lean-canvas](08-lean-canvas.md) y [07-payments](../06-stellar/07-payments.md).

## 1. Encuadre

praev es **reputación predictiva sobre eventos con consecuencia socioeconómica**, útil para empresas y para personas. No es un mercado de predicción ni de apuestas, aunque el concepto se confunda con ellos: nadie pone dinero sobre un resultado y el ingreso sería por servicio, no por comisión sobre apuestas.

- La portada cuenta praev como un mercado de dos lados sin dinero ligado al resultado (ADR-056). En materiales de financiamiento (Instawards, SCF) no se presenta como "mercado de predicción" ni se habla de rentabilidad: las reglas del SCF excluyen proyectos de juego y la asesoría de inversión.
- Los mercados de predicción sirven como prueba de que existe demanda por probabilidades. La diferencia de praev es el historial verificable de quién acierta, no el pozo.

## 2. Las preguntas de negocio y qué hay hoy

| Pregunta | Respuesta actual | Evidencia |
|---|---|---|
| ¿Quién lo necesita? | Quien debe decidir antes de un hecho: importador o tesorería con pagos en dólares, agroexportador expuesto a lluvia o El Niño, abastecimiento | **Ninguna validada.** Compradores posibles, no confirmados |
| ¿Cómo paga? | Precio fijo por pregunta; suscripción por flujo de decisión; API, Bench y patrocinio después | Pagos de patrocinio y propina probados en testnet; el reparto no está implementado |
| ¿Cuánto? | Hipótesis de US$500 a 2.000 al mes por flujo (investigación, por validar). No hay oferta con precio real | Ninguna |
| ¿Cómo cubre la demanda de inicio a fin? | Pide quien decide, pronostican personas, consenso al cierre, decisión registrada, resolución oficial, puntaje, historial que atrae mejores pronosticadores | El ciclo técnico está probado; la demanda no |

**Ilustración del precio, no un dato:** lo máximo que alguien paga está acotado por lo que pierde si decide mal (la exposición). El umbral de acción p* = C/L ya formaliza esa idea. El precio razonable sería una fracción pequeña de esa exposición, y solo pilotos con precio real lo confirman.

## 3. Identidad pseudónima

La identidad de praev es una cuenta de Stellar y la reputación sigue a la dirección, no a la persona. Eso permite que alguien tenga un historial verificable sin revelar quién es, y que quien pide y quien pronostica se beneficien sin conocerse.

- Quien quiera mostrar su historial a un tercero (un empleador, un cliente) puede vincular su identidad por decisión propia.
- Límite: una persona puede controlar varias cuentas (ver 01-users). Si algún pago depende de la reputación, hay que resolver el abuso por cuentas múltiples (P1: detección de Sybil) antes de repartir dinero.

## 4. Precio con referencia de la plataforma y oferta del comprador ("subasta")

Idea: el comprador ofrece un precio por una pregunta, y la plataforma publica además un **precio estándar de referencia** con sus componentes, para que se vea por qué conviene pagar más o menos.

Componentes candidatos del precio de referencia (por definir): dificultad (frecuencia histórica e incertidumbre), horizonte, tamaño de la exposición de quien decide, costo de resolver con la fuente, número de pronosticadores buscados y profundidad de reputación disponible.

**Reglas que no se rompen:**
1. El pago **nunca depende de quién acierta**. Es por participar, no por el resultado. Sin esto, deja de ser reputación y pasa a ser apuesta.
2. Los componentes del precio son visibles para el comprador y para quien pronostica.
3. El patrocinio se divulga, la regla se congela y el resolvedor es independiente de quien paga (firewall editorial de 05-business).

**Conflicto con lo vigente:** P0 fija el precio por servicio y deja fuera el "monto elegido por el cliente" (07-payments). La subasta lo cambiaría, así que requiere ADR. Los esquemas de reparto de ingresos sin marco regulatorio están excluidos de los programas de financiamiento: esta idea no va en la propuesta de Instawards.

## 5. Canal de comunicación sin revelar identidades

Idea: un canal sencillo entre quien pide y quien pronostica sin que se sepan quiénes son. Es útil para evitar que se lleven la relación fuera, pero **tiene que respetar la independencia del pronóstico**.

- **Antes del cierre:** solo aclaraciones públicas y estructuradas, ligadas a la pregunta (por ejemplo, las que publica el curador). Sin mensajes privados entre quien decide y quien pronostica: podrían sesgarlo, filtrarle información o pagarle por una respuesta.
- **Después de la resolución:** mensajes privados opcionales, con consentimiento de ambos.
- Cualquier canal es una vía de fuga (alguien pasará un teléfono). Se puede filtrar, pero no evitar del todo. Por eso el negocio no debe depender solo del secreto.
- Requiere moderación y revisión de cumplimiento antes de abrirse.

## 6. Retención sin cautiverio

El riesgo es que dos partes se conozcan y se lleven la relación. La respuesta de diseño no es retenerlas a la fuerza:

1. **Cobrar por pregunta o por flujo de decisión, no por presentar a las partes.** Sin comisión por negocios cerrados no hay nada que esquivar.
2. **Lo que se repite es la medición:** cada temporada hay preguntas nuevas, y cada pronóstico se sella y se resuelve.
3. **Lo que no se lleva fuera es la neutralidad:** un historial verificable y una resolución por fuente oficial solo valen si los lleva un tercero.
4. **Que el comprador pida el historial al proveedor.** Si eso pasa, el historial es criterio de compra y los proveedores lo necesitan.
5. El historial pertenece a su autor y es portable. No se retiene como rehén.

## 7. Piloto de descubrimiento: empresas agrotech del norte del Perú

Origen: una startup agrotech que ayudaba a empresas a decidir sobre sus cultivos con sensores, satélites y drones, a escala de toneladas y con muchas empresas del norte del Perú. Es **una pista de descubrimiento, no un cliente**; no se sabe si emiten probabilidades.

| Rol posible | Qué haría | Notas |
|---|---|---|
| Pronosticador (empresa) | Sellar sus predicciones y construir un historial que mostrar a sus clientes | Condición: que de verdad emitan probabilidades |
| Canal | Traer a sus clientes agroexportadores como quienes deciden | Donde está la demanda |
| Quien decide | Registrar decisiones tomadas por sus clientes | Media |
| Fuente de datos | Aportar evidencia a quienes pronostican | **Nunca como quien resuelve:** la fuente que ayuda a pronosticar no decide la verdad; resuelve una fuente oficial pactada (SENAMHI, ENFEN, BCRP) |

Preguntas para la conversación:
1. ¿Qué decisiones toman sus clientes y con cuánta anticipación?
2. ¿Cómo prueban hoy que acertaron?
3. ¿Sus clientes les piden ese historial?
4. ¿Qué eventos importan (lluvia, El Niño Costero, plagas, precios, tipo de cambio)?
5. ¿Alguien pagaría por una pregunta o un flujo con alertas? ¿Cuánto?
6. ¿Aceptarían sellar un pronóstico de prueba?

Las preguntas del MVP que ya existen les sirven: lluvia en Piura (SENAMHI), El Niño Costero (ENFEN) y tipo de cambio (BCRP). Solo lo que haya ocurrido cuenta como evidencia de conversación con usuarios.

## 8. Riesgos y huecos

- **Arranque de dos lados:** sin pronosticadores el consenso no vale, y sin consenso nadie paga.
- **Circularidad del reparto por reputación previa:** al comienzo nadie tiene reputación. Hace falta una siembra (torneos, patrocinio público) o un reparto inicial distinto, por definir.
- **Cuentas múltiples (Sybil):** ver el apartado 3.
- **Anonimato frente a credencial:** quien quiere demostrar su habilidad a terceros terminará revelando su identidad. La vinculación opcional lo permite.
- **Cumplimiento (no verificado):** si algún día hay pagos a pronosticadores, pueden aplicar obligaciones de KYC y de prevención de lavado de dinero. Revisar con asesoría antes de diseñarlo.
- **Marca:** el vocabulario de "picks" puede leerse como lenguaje de apuestas. Revisar en la próxima iteración de copy.

## 9. Qué hace falta antes de implementar algo de esto

1. Entrevistas con 15 a 20 responsables de decisión y al menos una oferta con precio real (05-business, 02-open-questions).
2. Pronosticadores reales que sellen (hipótesis H7) y la prueba con wallet real (T25).
3. ADR para cada cambio de semántica: precio ofrecido por el cliente, mensajes privados, reparto por reputación.
4. Detección de cuentas múltiples antes de repartir dinero.
5. Revisión de cumplimiento.

## Fuentes

[05-business](05-business.md) · [08-lean-canvas](08-lean-canvas.md) (hipótesis H1 a H8) · [07-payments](../06-stellar/07-payments.md) · [01-users](../01-product/01-users.md) · [02-open-questions](../10-decisions/02-open-questions.md) · ADR-030 y ADR-056.

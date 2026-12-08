# Brief de praev: qué necesita de verdad y cómo manejarlo en Stellar

Documento de trabajo, no especificación del producto. Escrito para ti y para alimentar la consulta a Raven. **Lo que está verificado en el repo se marca como tal.** Lo que viene de conocimiento general sobre otras redes **no se verificó hoy** y está señalado.

## 1. Qué es praev, en cuatro capas

| Capa | Contenido |
|---|---|
| Identidad | Un registro verificable de quién anticipa bien qué: pronósticos sellados antes del hecho y puntuados contra una fuente pactada de antemano |
| Mecanismo | Compromiso → cierre → revelado → resolución → puntaje → verificación pública. Nadie pone dinero sobre el resultado |
| Caso del MVP | Preguntas sobre Perú (tipo de cambio, lluvia, El Niño) que resuelven BCRP, SENAMHI y ENFEN |
| Implementación | Next.js, PostgreSQL, contrato Soroban en Testnet |

## 2. Qué necesita de verdad

Son las propiedades que el producto promete. La cadena importa solo por las que necesitan un tercero neutral.

| # | Necesidad | ¿Necesita cadena? |
|---|---|---|
| N1 | **Orden y reloj neutrales:** nadie, ni praev, puede colar un pronóstico después del cierre | Sí |
| N2 | **Inmutabilidad de lo sellado:** versiones solo hacia adelante, sin reescritura | Sí |
| N3 | **Autoría:** solo el titular firma su pronóstico | Sí (firma de cuenta) |
| N4 | **Separación de roles:** curador, resolvedor y pronosticador no se mezclan | Sí, si se quiere que sea verificable |
| N5 | **Verificación sin confiar en praev:** un tercero recalcula hashes y puntaje | Sí, y es lo que el sprint refuerza |
| N6 | **Escritura barata y rápida:** actualizar un pronóstico muchas veces no debe costar | Depende de la red |
| N7 | **Claves operativas seguras:** multifirma, sin una sola llave que lo decida todo | Depende de la red |
| N8 | **Entrada y salida de dinero local** (futuro, para la capa comercial) | Depende de la red |
| N9 | **Datos y fuentes:** adaptadores a BCRP, SENAMHI, etc., con evidencia guardada | **No** |
| N10 | **Pronosticadores reales y quien decide** (la demanda) | **No** |

## 3. Qué da Stellar y qué hay en otras redes

La última columna es conocimiento general y **no se verificó hoy**.

| Necesidad | Qué usa praev en Stellar | Equivalente en otras redes | Qué tan replicable |
|---|---|---|---|
| N1, N2 | Contrato Soroban; el reloj es el timestamp del ledger; estado persistente con TTL | Cualquier red con contratos | Muy replicable |
| N3, N4 | `require_auth` por dirección; roles en el contrato | Firma del remitente en EVM o de la cuenta en Solana | Muy replicable |
| N5 | Eventos del contrato, hashes SHA-256, RPC público | Igual | Muy replicable |
| N6 | Ledger de unos 5 s y comisiones de fracciones de centavo (según el README) | Solana y las L2 de Ethereum también son baratas y rápidas; Ethereum L1 es caro | Replicable fuera de L1 |
| N7 | **Multifirma nativa de cuenta**, con umbrales por tipo de operación, sin escribir contrato | Contratos de multifirma (Safe en EVM, Squads en Solana) | Replicable, con más piezas |
| N8 | Anclas y SEP-24, USDC emitido por Circle; fuerte presencia en Latinoamérica | Hay rampas en otras redes, pero sin un estándar equivalente | **Aquí Stellar se diferencia** (capa futura) |
| N9, N10 | Ninguna | Ninguna | **No es cuestión de red** |

## 4. Veredicto honesto: sí, es replicable

El **núcleo técnico** (compromiso, revelado, puntaje y roles) se puede escribir casi igual en otras redes. Si un revisor lo dice, tiene razón y conviene no negarlo.

Lo que **no** se copia con solo reescribir el contrato:
1. **El historial acumulado y su credibilidad.** Un puntaje vale lo que valen las preguntas, las fuentes y el tiempo que lleva acumulándose.
2. **Los adaptadores a fuentes oficiales peruanas** y la evidencia guardada de cada resolución.
3. **La comunidad:** pronosticadores reales y gente que toma decisiones con esto.
4. **El ecosistema local:** el capítulo, las anclas y los usuarios que ya están en Stellar.

Conclusión para la propuesta: Stellar es **la mejor opción para esta capa**, no **la única posible**. Esa afirmación se puede defender; la otra no.

## 5. Cómo manejarlo en Stellar

1. **Mantener la frontera de cadena que ya existe.** El dominio (`src/domain`) no toca la red; todo lo de Stellar está en `src/server/stellar` (verificado en el repo). Eso da portabilidad sin prometerla. **No la vendas como "multicadena" en el Instaward:** el correo pide que Stellar sea el corazón.
2. **Usar lo nativo antes que escribir contrato:** multifirma clásica para el curador (cero código) y `require_auth` por miembro del comité.
3. **No depender del RPC para la historia.** Mantener un indexador propio que guarde los eventos. Ya existe `chain:reconcile`. *Pendiente de confirmar con Raven:* cuánto tiempo conserva el RPC los eventos.
4. **Pensar en el costo de persistencia:** TTL de 30 días para preguntas y sellos, 120 para perfiles y revelados (propuesto en `02-contrato-v2.md`). Alguien tiene que pagar las extensiones, y cualquiera puede hacerlo.
5. **Identidad = cuenta Stellar.** La reputación sigue a la dirección, no a una fila de la base de datos.
6. **Dinero:** sin custodia ni apuestas. Los pagos de prueba son de precio fijo y no dependen del resultado. La capa de pagos y rampas es futura y es donde Stellar sí marca la diferencia.
7. **Dejar para después:** smart accounts y passkeys (reducen la fricción de la wallet), SEP-10 y OpenZeppelin. El stack del repo dice que OpenZeppelin Stellar 0.8.0 exigía `soroban-sdk ^28` mientras praev usa la 30; hay que revisarlo.

## 6. Lo que praev necesita para llegar a producción (casi nada es cadena)

| Falta | Por qué importa |
|---|---|
| Pronosticadores reales | Hoy los 31 sellos son de 10 cuentas del equipo; sin gente real, el historial no significa nada |
| Prueba con wallet real (T25) | Es el caso que decide si el ciclo humano funciona; está NOT RUN |
| Fuentes y resolvedores creíbles | Hoy resuelve un operador; comité y disputas están pendientes |
| Quien decide | Sin demanda, nadie pronostica |
| Auditoría y Mainnet | Fuera del sprint |

## 7. Cómo decirlo en el SOW (opcional, en inglés)

Si quieres adelantarte a la objeción, añade al apartado "Why Stellar" algo así:

> The commit-reveal and scoring pattern could be written for other smart-contract networks, and we do not claim otherwise. We build it on Stellar because the history must be cheap to write and update, role keys need native multisig with per-operation thresholds, and the future payment layer depends on local anchors and USDC in Latin America. What is hard to copy is the accumulated track record, the official-source adapters and the community around them.

Mi recomendación: sí, ponla. Reconocer lo replicable da más credibilidad que negarlo, y no contradice que Stellar sea el centro del sprint.

## 8. Qué preguntarle a Raven (en la sesión donde está conectado)

1. ¿Cuánto tiempo conserva el RPC de Soroban los eventos en Testnet y en Mainnet? ¿Qué se recomienda para conservar la historia?
2. ¿Qué proyectos de predicción, pronósticos o reputación recibieron SCF o Instawards, y cómo se presentaron? ¿Alguno fue rechazado por parecer juego?
3. ¿Qué dicen las reglas del SCF sobre "gambling" y existen ejemplos o aclaraciones?
4. ¿Qué anclas de Latinoamérica usan SEP-24 y con qué monedas locales?
5. ¿Hay límites de TTL de Testnet distintos de Mainnet para entradas persistentes?

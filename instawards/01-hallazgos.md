# Hallazgos y sugerencias

Origen de cada hallazgo: **Raven** (documentación o reglas consultadas el 7 dic), **repo** (leído en este árbol) o **análisis** (criterio técnico, sin fuente externa).

## Prioridad alta: corregir antes de enviar

### H1. Se puede revelar solo lo acertado
- **Problema:** el SOW no pone plazo a `reveal` ni cuenta lo no revelado. Quien selle fuera de praev puede esperar el resultado y revelar solo sus aciertos.
- **Origen:** análisis; repo (`docs/04-domain/04-forecast.md`, «Revelado y validez»).
- **Cambio:** `reveal` sin firma (lo puede enviar cualquiera con la preimagen) y perfil con contadores `sealed`, `revealed`, `scored`.
- **Límite que queda:** los contadores lo hacen visible, no lo impiden. `sealed − revealed` incluye preguntas aún abiertas.

### H2. Evidencia que normalmente no existe
- **Problema:** el SOW promete hashes de un `reveal` rechazado, de una llave que no logra finalizar y de un cambio de curador prematuro. Si la simulación falla, la transacción no se arma ni se envía.
- **Origen:** repo (`assembleTransaction` del SDK instalado lanza error si la simulación falla); Raven ([guía de simulación](https://developers.stellar.org/docs/build/guides/transactions/simulateTransaction-Deep-Dive#error-handling)).
- **Cambio:** mostrar los rechazos con pruebas negativas y con la salida de simulación que devuelve el código de error.

### H3. La ventana de disputa no tiene cómo disputar
- **Problema:** hay `propose_resolution`, `approve` y `finalize`, pero ninguna función de disputa.
- **Origen:** análisis.
- **Cambio:** quitar la ventana. El segundo voto igual resuelve. `expire` marca INVALID tras el plazo.

### H4. Quién elige el comité
- **Problema:** si el curador asigna el comité por pregunta (como hoy el resolvedor), un curador comprometido pone sus propias llaves.
- **Origen:** repo (`lib.rs:182-199`); análisis.
- **Cambio:** comité fijo, definido en el constructor.

### H5. El timelock del curador no aporta
- **Problema:** la cuenta multifirma rota firmantes sin pasar por el contrato, así que el retardo no los cubre. Además, nadie distinto del curador puede vetar el cambio.
- **Origen:** Raven ([Set Options](https://developers.stellar.org/docs/learn/fundamentals/transactions/list-of-operations#set-options)); análisis.
- **Cambio:** quitarlo. La rotación es nativa.

### H6. Las tres llaves en una sola mano
- **Problema:** un 2 de 3 donde praev tiene las 3 no quita la confianza en praev.
- **Origen:** análisis.
- **Cambio:** dos miembros externos, o declarar que el sprint prueba el mecanismo y no la independencia.

### H7. Umbral alto de la multifirma
- **Problema:** cambiar firmantes o umbrales usa el umbral **alto**. Por defecto todos los umbrales son 0, así que fijar solo el medio deja que una llave desarme la multifirma.
- **Origen:** Raven ([umbrales](https://developers.stellar.org/docs/learn/fundamentals/transactions/signatures-multisig#thresholds), [Set Options](https://developers.stellar.org/docs/learn/fundamentals/transactions/list-of-operations#set-options)).
- **Cambio:** medio = 2 y alto = 2, después de agregar los firmantes.

## Prioridad media: redacción

| # | Dice | Cambio | Origen |
|---|---|---|---|
| H8 | «canonical JSON, which Soroban cannot reproduce» | El contrato podría hashear los bytes; lo que no puede en la práctica es leer el JSON para validar la probabilidad | análisis |
| H9 | «fixed-width preimage» | `xdr(Address)` mide 44 bytes en cuentas G y 40 en contratos C. Decir «binary preimage» | repo (medido con el SDK) |
| H10 | «the contract stores only a hash commitment» | Subestima v1: ya aplica roles, ventanas de tiempo, secuencia y estados finales | repo (`lib.rs:197-214`, `265-281`) |
| H11 | «If the curator key is compromised…» | Con 2 firmas puede crear y **cancelar** preguntas abiertas | repo (`lib.rs:376-390`) |
| H12 | «Revenue sharing based on reputation» en fuera de alcance | Quitarlo: nombra justo lo que despierta sospecha | análisis |

## Prioridad baja: diseño

| # | Sugerencia | Origen |
|---|---|---|
| H13 | Incluir la dirección del contrato en la preimagen (separación de dominio) | análisis |
| H14 | Vector de prueba compartido entre Rust y TypeScript antes de integrar | análisis |
| H15 | El contrato no puede comprobar `informationCutoff`; el verificador debe marcarlo | repo (`04-forecast.md`) |
| H16 | El verificador debe comparar la probabilidad revelada con la del JSON de la tesis | análisis |
| H17 | TTL más largo para perfiles y revelados; nunca `temporary` para votos o «ya puntuado» | Raven ([archivado](https://developers.stellar.org/docs/learn/fundamentals/contract-development/storage/state-archival#contract-data-automatic-restoration), skill de contratos) |
| H18 | Atestar el build con GitHub Actions si sobra tiempo | Raven ([Build Info](https://developers.stellar.org/docs/tools/lab/smart-contracts/contract-explorer#build-info)) |

## Lo que está bien

- `require_auth` por miembro, una transacción por voto.
- `require_auth` con cuenta clásica multifirma: usa el umbral medio ([authorization](https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization)).
- Meter la cuenta del autor en la preimagen para impedir la copia.
- ADR antes del código y v2 como despliegue nuevo.
- Las 26 pruebas del contrato que cita el SOW coinciden con las del repo (contadas, no ejecutadas hoy).
- El SOW declara que T25 no se ha corrido y que los sellos son de cuentas técnicas.

## Piezas nativas

| Pieza | Decisión | Motivo |
|---|---|---|
| Multifirma clásica | Usar para el curador | Cero código |
| Multifirma clásica como resolvedor | No | Funcionaría sin tocar el contrato, pero los votos no quedan separados en el ledger y los firmantes se pueden cambiar entre ellos |
| [OpenZeppelin stellar-contracts](https://developers.stellar.org/docs/tools/openzeppelin-contracts) (Access Control, Time lock, Governor, Smart Accounts) | Después del sprint | Más integración de la que pide un comité de 3 |
| Passkeys / smart wallets | Después del sprint | No resuelve ninguno de los tres puntos de confianza |

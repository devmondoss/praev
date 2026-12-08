# Contrato v2: definición propuesta

Propuesta, no implementada. Cambia la semántica de ADR-026 y trae a P0 el revelado on-chain (hoy P1 en `docs/02-mvp/01-scope.md`): antes de programar van **ADR-058** (compromiso, `reveal`, `score`) y **ADR-059** (comité y curador).

## Principios

1. El contrato decide con lo que puede comprobar: hashes, tiempos, firmas y enteros.
2. El texto de la tesis sigue fuera de la cadena.
3. Sin función de upgrade ni de rotación. v1 queda como registro histórico y no se migra.

## Compromiso

```
commitment = SHA256(
    "praev.commit.v2"          15 bytes ASCII
 || xdr(contract_address)      40 bytes
 || question_id                32 bytes
 || xdr(forecaster)            44 bytes (G) o 40 (C)
 || seq                        u32 big-endian
 || probability_bps            u32 big-endian
 || thesis_hash                32 bytes
 || salt                       32 bytes
)
```

- `thesis_hash = SHA256(c14n(ThesisPayload))`: es el compromiso de v1. El esquema `praev.thesis.v1` y el canonicalizador no cambian.
- `salt` es la misma `salt` del payload, decodificada de 64 hex.
- En TypeScript: `Address.fromString(a).toScVal().toXDR()`. En Rust: `address.to_xdr(&env)`.
- **Confirmado el 7 dic** con un vector común: ambos lados dan los mismos bytes. Entradas: contrato `CD6NNKKS…KY5X` (el de v1, como sustituto), autor `GBM6H4HB…BUPU`, `question_id` = 32 bytes `0x11`, `seq` = 1, `probability_bps` = 7000, `thesis_hash` = 32 bytes `0x33`, `salt` = 32 bytes `0x44`. Preimagen de 203 bytes (15 + 40 + 32 + 44 + 4 + 4 + 32 + 32); `SHA-256` = `df9caa87297b02126bcfa098c7be06ae04985ac4105237e7798dee962e0aa36b`, con `soroban-sdk` 30.0.0 y `@stellar/stellar-sdk` del repo. Al desplegar v2 la dirección del contrato cambia: hay que regenerar el vector con ella.

## Estado

| Clave | Almacenamiento | Contenido |
|---|---|---|
| `Curator`, `Committee`, `SchemaVersion` | instance | cuenta, 3 cuentas, `2` |
| `Question(id)` | persistent | como v1, sin `resolver` |
| `Forecast(id, addr, seq)`, `LatestSeq(id, addr)` | persistent | como v1 |
| `Reveal(id, addr)` | persistent | `probability_bps`, `thesis_hash`, `revealed_at`, `scored` |
| `Profile(addr, mode)` | persistent | `sealed`, `revealed`, `scored`, `loss_sum: u64` |
| `Votes(id)` | persistent | lista de `(member, outcome, evidence_hash)` |
| `Resolution(id)`, `CancelReason(id)` | persistent | como v1 |

## Funciones

| Función | Firma | Reglas |
|---|---|---|
| `__constructor(curator, committee)` | despliegue | 3 miembros distintos, ninguno es el curador |
| `create_question(id, spec_hash, mode, closes_at, observation_start, observation_end, resolve_after, resolve_by)` | curador | validaciones de v1 |
| `cancel(id, reason_hash)` | curador | solo antes del cierre |
| `submit_forecast(id, forecaster, seq, commitment)` | autor | validaciones de v1; rechaza curador y comité; con `seq = 1` suma `sealed` |
| `reveal(id, forecaster, probability_bps, thesis_hash, salt)` | ninguna | desde `closes_at`, en cualquier estado de la pregunta; solo la última versión; una vez; `probability_bps ≤ 10000`; el hash debe coincidir; suma `revealed` |
| `approve(id, member, outcome, evidence_hash)` | el miembro | pregunta activa; `resolve_after ≤ t ≤ resolve_by`; `outcome` 0, 1 o 2; un voto por miembro; hash distinto de cero. Con 2 votos idénticos en `outcome` y `evidence_hash`, resuelve en la misma llamada |
| `expire(id)` | ninguna | `t > resolve_by` y sigue activa: INVALID, con `evidence_hash` en ceros |
| `score(id, forecaster)` | ninguna | pregunta RESOLVED; hay `Reveal` sin puntuar |
| `get_profile(addr, mode)` y lecturas | ninguna | ceros si no hay perfil |

Desaparecen `resolve` e `invalidate`.

### Puntaje

```
loss  = (probability_bps − 10000·y)²      0 .. 100_000_000
Brier = loss_sum / (scored · 100_000_000)
```

Ejemplo de `docs/04-domain/10-reputation.md`: p = 7000, y = 1 da 9.000.000, es decir 0,09.

## Estados de una pregunta

```
ACTIVE ── cancel (antes del cierre) ──────────> CANCELLED
ACTIVE ── 2º voto igual con 0 o 1 ────────────> RESOLVED   (puntúa)
ACTIVE ── 2º voto igual con 2 ────────────────> INVALID
ACTIVE ── expire (después de resolve_by) ─────> INVALID
```

## Errores

Se conservan 1 a 11 de v1. Nuevos: `NotClosed` 12, `Mismatch` 13, `AlreadyRevealed` 14, `NotRevealed` 15, `AlreadyScored` 16, `NotResolved` 17, `NotMember` 18, `AlreadyVoted` 19, `InvalidCommittee` 20.

## Eventos

`q_created` (sin `resolver`), `forecast`, `cancelled`, `resolved`, `invalid` y los nuevos `revealed`, `voted`, `scored`.

## TTL

| Entradas | Umbral | Extender a |
|---|---|---|
| Preguntas, sellos, votos | 259.200 | 518.400 (30 días, como ADR-020) |
| `Profile`, `Reveal` | 518.400 | 2.073.600 (120 días) |

El tope citado por la skill oficial es de unos 180 días en Mainnet; revisar el de Testnet. Las entradas persistentes archivadas se restauran, y cualquiera puede extender su TTL.

## Fuera de la cadena

| Pieza | Cambio |
|---|---|
| Sellado (navegador y rival IA) | calcular el compromiso v2 a partir del actual |
| Revelado | un proceso que llama `reveal` tras el cierre con una cuenta sin ningún rol, solo para pagar comisiones |
| Resolución | cada miembro firma `approve` con su wallet |
| Indexador | eventos nuevos |
| Verificador | comprueba `reveal` y `score`; marca si la probabilidad del JSON o `informationCutoff` no cuadran |

## Lo que sigue fuera del contrato

Calibración, skill frente al ancla, consenso y filtros por categoría. El contrato no impide cuentas múltiples de una misma persona ni que el curador publique preguntas fáciles.

## Pruebas mínimas

- `reveal`: correcto; falla si cambia probabilidad, `thesis_hash`, sal, autor (copia) o contrato; antes del cierre; dos veces; probabilidad > 10000.
- Una versión anterior a la última no se puede revelar.
- `score`: ejemplos de reputación; antes de resolver; INVALID; dos veces; LIVE y DEMO separados.
- Contadores: `sealed` sube una vez por pregunta aunque haya varias versiones.
- `approve`: no miembro; sin firma; voto repetido; votos divididos; fuera de plazo.
- `expire`: antes de tiempo; después con y sin votos.
- Constructor: miembro repetido; curador dentro del comité.
- Curador y comité no pueden pronosticar.
- Vector fijo del compromiso igual en Rust y TypeScript.

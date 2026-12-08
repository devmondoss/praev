# Plan del sprint (30 días, un desarrollador)

## Entregables

| # | Entregable | Evidencia | US$ |
|---|---|---|---|
| 1 | Contrato v2: `reveal` y `score` con perfil | commits, salida de `cargo test`, ADR, hashes de despliegue, `reveal` y `score`, perfil igual al recálculo independiente | 1.900 |
| 2 | Comité 2 de 3 y curador multifirma | pruebas negativas por rol, hashes de dos votos que resuelven y de un `expire`, creación con dos firmas, tabla de llaves | 1.200 |
| 3 | Integración y ciclo con wallets reales | video, registro de T25, hashes, verificador en verde, documentos al día | 1.900 (1.600 + 300 infraestructura) |
| | **Total** | | **5.000** |

Los montos son una propuesta: ajústalos a tus horas y costos reales.

## Semanas

| Semana | Trabajo | Se da por hecho si |
|---|---|---|
| 1 | ADR-058 y 059; vector de prueba; curador multifirma; T25 sobre v1; `reveal` | vector igual en Rust y TS; T25 registrado, pase o falle |
| 2 | `score`, perfil, contadores, `approve`, `expire`; pruebas; despliegue | pruebas en verde; ciclo completo en Testnet |
| 3 | sellado, proceso de revelado, indexador, verificador, panel de operación | una pregunta v2 recorre el ciclo desde la app |
| 4 | T25 sobre v2 con dos wallets; documentos; video; informe | paquete de evidencia publicado |

**Riesgo principal:** la semana 3. Toca sellado, rival IA, indexador, verificador y operación a la vez.

**Dependencia externa:** el comité necesita que sus miembros firmen en una fecha concreta. Pactarla en la semana 1. Las preguntas de prueba deben tener plazos de horas, no de semanas.

## Recortes, en este orden

1. Atestación del build y TTL largos.
2. Panel de operación para el comité (firmar por CLI o Stellar Lab).
3. Mostrar el perfil on-chain en la página de historial (queda en el verificador).

No se recortan `reveal`, `score`, el quórum ni T25.

## Fuera del sprint

Mainnet, auditoría externa, pagos de cualquier tipo, tokens, varios agentes, resolución automática de todas las fuentes, red de resolvedores, marketing, migración de preguntas v1, rotación de comité dentro del contrato, ventana de disputa.

## Después

Auditoría, pronosticadores reales, comités por fuente, penalizar o limitar el no revelado, rotación y disputa (revisar OpenZeppelin), Mainnet. Siguiente paso: Instaward de seguimiento o SCF Build Award, si es elegible.

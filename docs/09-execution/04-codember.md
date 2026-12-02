# Checklist Codember y rúbrica

**Estado:** Según bases aportadas; verificar plataforma de entrega · **Versión:** 1.2 · **Fecha:** 2026-12-01

Los informes y bases compartidas indican Stellar testnet, repo público, contrato o interacción verificable, README, video máximo 3 minutos, entrega 4 dic 23:59 Lima y demo 5 dic. Pesos: Stellar 25%, funcionalidad 25%, problema/impacto 20%, innovación 15%, UX 15%. No usar apuestas ni especulación. Declarar código previo y AI si aplica según bases, no ocultar reutilización. Checkpoint enviado el 25 nov 2026 (sin commit base: no hay código previo). No asumir ganadores ni puntos.

**Calendario oficial:** entrega en APEX 4 dic 23:59; Demo Day 5 dic 09:00 en Lima (no afecta la clasificación); evaluación del jurado 5–7 dic con repo, testnet y video; anuncio 8 dic.

**Puntuación de progreso en el Hub** (independiente del jurado; fuente: stellar.mintedinpe.com/codember):
- Constancia: 1 punto por día con commits, máximo 5 por semana (lunes a domingo, hora de Lima).
- Solo cuenta la rama `main` y commits cuyo autor coincida con el GitHub inscrito. No cuentan merges, bots, autores externos ni correos no vinculados a GitHub.
- Hitos revisados por la organización, una vez cada uno: funcionalidad (5), integración Stellar en testnet (10), pruebas/documentación/demo (5).

| Peso | Evidencia a mostrar |
|---|---|
| Stellar 25 | contract ID, create/forecast/resolve, tx y verificador |
| Técnica 25 | ciclo real, tests, errores, reproducibilidad |
| Impacto 20 | caso climático/abastecimiento, beneficiarios y decisión |
| Innovación 15 | conexión forecast verificable→decisión→resolución→score |
| UX 15 | lectura pública, firma solo al actuar, estados claros |

Entrega: repo público y commits, descripción problema/solución, stack, arquitectura, instrucciones, IDs testnet/explorer reales, equipo, declaración AI/código previo, demo URL, limitaciones. Verificar requisitos exactos vigentes y formato del portal. La documentación actual no satisface por sí sola requisito de funcionalidad; todos los artefactos de ejecución siguen pendientes.

## Evidencia por criterio (1 dic)

| Peso | Evidencia disponible |
|---|---|
| Stellar 25 | Contrato `CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X` ([explorador](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X)); crear, sellar y resolver con las transacciones del [README](../../README.md#evidencia-verificable-stellar-testnet); firma humana con el flujo preparar/firmar/enviar; `/verify/<id>` recalcula contra el contrato |
| Técnica 25 | 374 tests de Vitest + 26 de Rust, clon limpio verde, CI en GitHub, ciclo real reproducible (`demo:seed`, `question:resolve`), errores estándar, TTL renovado |
| Impacto 20 | Tipo de cambio para quien paga o cobra en dólares y lluvia en Chulucanas para quien cosecha o protege cultivos, con su decisión y fuente oficial |
| Innovación 15 | Tesis sellada → revelado → resolución con manifest anclado → perfil recalculable → decisión; el verificador sin confianza |
| UX 15 | Lectura pública sin wallet, firma solo al actuar, móvil primero con tema claro/oscuro, estados claros y sin desbordamiento a 360 px |

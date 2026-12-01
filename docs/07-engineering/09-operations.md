# Operación diaria (runbook del operador)

**Estado:** Vigente · **Versión:** 1.0 · **Fecha:** 2026-12-01

praev se opera desde la máquina del operador porque las llaves (`curator`, `resolver`, `agent`) viven solo en el keystore de `stellar-cli` y nunca salen de ahí. No hay cron en la nube: lo que firma, firma el operador (ADR-008).

## Comando del día

```bash
npm run ops:daily                     # pide escribir SI antes de cada firma
npm run ops:daily -- --yes            # firma lo que esté listo sin preguntar
npm run ops:daily -- --dry-run        # solo muestra el plan, no firma ni publica nada
npm run ops:daily -- --days 5         # publica hasta 5 días por delante (1–14)
npm run ops:daily -- --skip-resolve   # solo publicar  ·  --skip-publish: solo resolver
```

Hace, en orden: **(1)** `chain:reconcile`; **(2)** resolver las preguntas vencidas (mismo preview, regla y manifest que `question:resolve`; lo que la fuente aún no publicó **espera**, no se invalida); **(3)** publicar las preguntas LIVE que falten con su ancla: tipo de cambio PE los próximos días hábiles (umbral sugerido: siguiente múltiplo de 0,005 sobre el último dato del BCRP) y lluvia de Chulucanas todos los días (umbral 1 mm); **(4)** reconciliar de nuevo. Es idempotente: lo ya publicado se salta.

## Calendario hasta la entrega

| Cuándo (PET) | Qué corre |
|---|---|
| Hoy y cada mañana | `ops:daily` (resuelve lo vencido, publica por delante) |
| 3 dic, tarde | La pregunta de tipo de cambio del 2 dic ya puede resolverse cuando el BCRP publique su dato; la lluvia del 2 dic, desde la 01:00 |
| 4 dic | `ops:daily`, renovar el TTL (ADR-020) y comprobar `/api/v1/health` y `/verify/<id>` en producción |

## Reglas que no se saltan

- Un dato faltante **no** se convierte en NO: la pregunta espera hasta `resolveBy` y solo entonces se invalida.
- Los feriados del Perú los mantiene el curador en `PE_NON_PUBLISHING_DAYS` (`src/domain/questions/daily-plan.ts`); el BCRP publica con un día de retraso.
- Una pregunta no se publica con menos de 10 minutos para el cierre.
- Nunca se pone una clave ni se sube nada fuera de testnet.

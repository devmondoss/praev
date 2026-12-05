# Operación diaria (runbook del operador)

**Estado:** Vigente · **Versión:** 1.1 · **Fecha:** 2026-12-05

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

## Catálogo de diciembre 2026

123 preguntas en `data/questions/catalogo-2026-12.json`. En la máquina del operador, con `DATABASE_URL` en `.env.local`, la identidad `curator` en el keystore de stellar-cli y testnet:

```bash
npm run question:bulk -- --dry-run          # valida las 123; no escribe ni firma
npm run question:bulk                       # crea las que faltan (id o título ya creado se omite)
npm run question:bulk -- --only <uuid>      # una, o varias separadas por coma
npm run question:bulk -- --limit 5          # las primeras 5 del archivo (después de --only)
```

Si la red bloquea el puerto 5432, exportar `PRAEV_DB_HTTP=1` antes (mismo efecto en `db:migrate` y `ops:daily`). El dry-run tiene que imprimir `valid: 123` e `invalid: 0`.

De esas 123, 61 se resuelven solas con la API de series del BCRP y 11 con SENAMHI. Las otras 51 no tienen adaptador: se crean con ancla de control (5000 bps, muestra 0) y las cierra el operador. Si la unidad es `evento (1=sí, 0=no)`:

```bash
npm run question:resolve -- <id> --observed 1 --evidence <archivo-de-la-fuente>
npm run question:resolve -- <id> --observed 0 --evidence <archivo-de-la-fuente>
```

`1` es SÍ y `0` es NO. El archivo es la evidencia que se guarda antes de firmar.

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

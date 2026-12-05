# Taxonomía de categorías

**Estado:** P0 · **Versión:** 1.3 · **Fecha:** 2026-12-05

praev no está atado a un país ni a un dominio (ADR-028). Cada pregunta lleva `category` (macro), `subcategory` y `country` (ISO 3166-1 alfa-2, o `XX` si es global). La taxonomía es un catálogo de datos en `src/domain`: habilitar una macro nueva no exige migrar el esquema.

**Admisión y resolución son distintas (ADR-044).** Una subcategoría se admite cuando el catálogo trae preguntas con esa agregación: eso deja crearlas. La resolución automática solo existe para la API de series del BCRP y para las estaciones SENAMHI listadas en `PRECIPITATION_STATIONS`. El resto lo cierra el operador con la fuente declarada. Un spike GO (variable, unidad, frecuencia, latencia, faltantes y licencia; ver [05-data-sources](../07-engineering/05-data-sources.md)) sigue siendo lo que autoriza a tratar una fuente como comprobada. Admitir una subcategoría no declara ese spike.

## Macrocategorías y subcategorías

| # | Macro (`category`) | Subcategorías (`subcategory`) | Fuentes candidatas | Estado |
|---|---|---|---|---|
| 1 | **Economía y finanzas** (`economy_finance`) | `fx_daily` · `inflation_monthly` · `policy_rate` · `sovereign_spread` · `reserves` · `markets` · `activity` · `public_spending` · `crypto_price` · `credit` · `credit_quality` · `lending_rates` · `tax_revenue` · `public_procurement` · `construction` · `consumption` · `business_confidence` · `real_exchange_rate` | BCRP, FRED, SUNAT, MEF, SEACE, ASOCEM, CoinGecko | **Admitida** |
| 2 | **Materias primas y energía** (`commodities_energy`) | `metals` · `oil_gas` · `power_demand` · `power_tariffs` | BCRP, Osinergmin, COES | **Admitida** |
| 3 | **Clima y ambiente** (`climate_environment`) | `precipitation` · `temperature` · `hydrology` · `air_quality` | SENAMHI WIS2. Solo `precipitation` está admitida | **Admitida** (`precipitation`) |
| 4 | **Agro y alimentos** (`agri_food`) | `wholesale_prices` · `coffee` · `harvest` · `supply` | BCRP, MIDAGRI. `harvest` y `supply` siguen en el mapa | **Admitida** |
| 5 | **Pesca** (`fisheries`) | `season` · `fishmeal` · `stock_assessment` · `landings` | PRODUCE, IMARPE, BCRP. `landings` sigue en el mapa | **Admitida** |
| 6 | **Logística y comercio exterior** (`logistics_trade`) | `exports` · `freight` · `tourism` · `air_traffic` · `port_status` | BCRP, APN, MINCETUR, Ositran. `port_status` sigue en el mapa. `air_traffic` usa `sum` | **Admitida** |
| 7 | **Riesgos naturales** (`natural_hazards`) | `earthquakes` (`sum`) · `enso` · `volcanic` | IGP, NOAA CPC, ENFEN. `volcanic` sigue en el mapa | **Admitida** |
| 8 | **Salud** (`health`) | `epidemiology` · `alerts` | CDC-Minsa. `alerts` sigue en el mapa | **Admitida** |
| 9 | **Regulación** (`regulation`) | `rules` · `rates_fees` | El Peruano, Congreso, PCM, MEF | **Admitida** |
| 10 | **Sociedad y conflictividad** (`society`) | `social_conflicts` · `employment` | Defensoría del Pueblo, BCRP | **Admitida** |
| 11 | **Tecnología y redes** (`tech_networks`) | `stellar_network` (`single` y `sum`) · `connectivity` | Horizon. `connectivity` sigue en el mapa | **Admitida** |

Banco Mundial (solo series anuales) no sirve para preguntas de corto plazo. Banxico (MX) y BCCh (CL) exigen token o registro; se evalúan cuando haya cuentas.

## Por qué estas dos macros en el MVP

- **Economía y finanzas**: el tipo de cambio diario se publica cada día hábil por bancos centrales, con historial largo para calcular el ancla. Una pregunta a 1–3 días se resuelve rápido, así que para el 4 dic puede haber decenas de resoluciones reales y un perfil de maker con datos, no simulado.
- **Clima y ambiente**: la lluvia de Chulucanas ya tiene GO (ADR-023) y demuestra que la misma tubería sirve para un fenómeno físico con consecuencias humanas.

## Plantillas de pregunta del MVP

| Subcategoría | Plantilla | Agregación | Ejemplo |
|---|---|---|---|
| `fx_daily` | ¿El {serie} publicado por {fuente} para el {fecha} será mayor que {umbral}? | `single` | ¿El tipo de cambio interbancario venta (S/ por US$) del BCRP del 2 dic 2026 será mayor que 3,500? |
| `inflation_monthly` | ¿La variación mensual de {índice} de {mes} será mayor que {umbral} %? | `single` | Solo si el cierre cae antes de la publicación oficial |
| `precipitation` | ¿La lluvia acumulada en {estación} entre {inicio} y {fin} superará {umbral} mm? | `sum` | Pregunta LIVE de ADR-023 |

El umbral se fija cerca del valor actual para que la incertidumbre sea real, y el ancla histórica (ver [06-consensus](06-consensus.md)) se calcula antes del cierre. Un día sin publicación (feriado, fin de semana) invalida la pregunta `single` conforme a su `missingPolicy: 'invalidate'`; por eso las plantillas apuntan a días hábiles.

## Implementación de la plantilla `fx_daily` (28 nov, HU-22)

`src/domain/questions/templates/fx-daily.ts` genera y valida la spec a partir de fecha, umbral, país y modo. Cierre a las 18:00 locales del día anterior; observación del día completo; resolución desde el fin del día y hasta 7 días después. Rechaza sábados y domingos; los feriados los revisa el curador. Solo admite países cuya fuente tiene GO en [05-data-sources](../07-engineering/05-data-sources.md). Una pregunta DEMO usa una fuente `urn:praev:fixture:fx-<país>-<fecha>`, nunca la fuente real.

**Escala exacta.** La API del BCRP publica promedios con hasta 14 decimales (25 nov: `3.49157142857143`) aunque declara `"dec":"3"` para mostrarlos. Por eso la plantilla usa `scale = 10^14`: cada valor publicado es un entero exacto (seguro en JS) y `gt` se compara sin redondear y sin agregar un campo de redondeo a la spec. El umbral admite 3 decimales.

## Plantilla `precipitation` (1 dic)

`src/domain/questions/templates/precipitation.ts`: escala 10 (0,1 mm), `sum` con `partial_yes_else_invalidate`. DEMO usa la fuente `urn:praev:fixture:rain-<id>` («Simulación técnica, no observación oficial»). **LIVE** usa `PRECIPITATION_STATIONS`. Chulucanas (WIGOS `0-604-1-08602104`) es la estación con GO (ADR-023). El catálogo añade, en la misma colección horaria y con la misma variable, Canchaque, Lancones, Tinajones, Von Humboldt (La Molina), Puno y Sicuani. `npm run question:rain -- --date <D> --threshold <mm>` genera la spec de Chulucanas.

**Propuestas:** el formulario `/proponer` ofrece las subcategorías admitidas, con el nombre en español. Ver [02-api](../07-engineering/02-api.md).

## Catálogo de diciembre 2026

`data/questions/catalogo-2026-12.json` trae 123 preguntas LIVE en `praev.question.v2`. Se cargan con `npm run question:bulk` (primero `--dry-run`). 61 usan la API de series del BCRP y se resuelven solas; 11 son lluvia SENAMHI de las estaciones de arriba y también; las otras 51 no tienen adaptador, se pueden crear igual y las cierra el operador. Cómo, en [09-oracle](09-oracle.md) y en el [runbook](../07-engineering/09-operations.md).

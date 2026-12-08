# English demo video: script (about 2:55)

Para regrabar o añadir voz en inglés. **No puedo regrabar el video:** el Short actual tiene subtítulos en español incrustados, así que un track de subtítulos en inglés se solaparía con ellos. Lo limpio es **grabar de nuevo con voz en inglés** (o una versión con voz en inglés y subtítulos propios).

La interfaz de la app está en español. Mientras narras, **nombra lo que ves en inglés** (glosario en `docs/reviewer-guide-en.md`) y pon un subtítulo corto en inglés sobre cada etiqueta en español.

Reglas del guion original que siguen vigentes (`docs/09-execution/03-demo.md`):
- Di siempre si el caso es **LIVE o DEMO**, y que las cuentas DEMO son técnicas y no hay dinero en juego.
- Si la red tarda en la firma, graba la espera real; no edites para fingir SUCCESS.
- No afirmes que praev ganó nada, ni precisión superior, ni impacto medido, ni usuarios reales.
- Si algo no carga, enseña el estado real y dilo; no lo sustituyas por una captura inventada.

| Time | On screen | Narration |
|---|---|---|
| 0:00–0:15 | Home, then tap **Explorar preguntas** | "Anyone who has to decide before something happens gets plenty of forecasts and no way to know whom to trust. praev is a public record of who anticipates well: people, and an AI rival, seal what they believe before the event. An official source decides afterwards." |
| 0:15–0:35 | The radar, then **Ver un caso resuelto** | "Everything here is readable without a wallet. Each card is a question with a frozen rule, an official source and a closing time. This one is LIVE. This one is labeled DEMO: a technical simulation, never counted in real rankings." |
| 0:35–1:05 | A resolved question, then **Comprobar el resultado** | "The official source resolved it. Now I verify: my own browser reads the Stellar contract and recomputes every hash. A match proves the record was not altered. It does not prove a forecast was right." |
| 1:05–1:45 | An open question, tab **Pronosticar**: probability, reasons, what would change my mind, sign with the wallet | "To forecast, I give a probability, my reasons and what would change my mind. The wallet connects only at the last step, and I sign on Stellar Testnet, with no money involved. Before the close, everyone else can only see how many forecasts are sealed." *(If it is a DEMO question, say so.)* |
| 1:45–2:05 | Tab **Decisión** | "A decision-maker can compare the consensus with their own action threshold and record what they decided. These are example amounts, saved only in this browser. It is not advice and not a measured saving." |
| 2:05–2:35 | **Historial**, then a profile | "Each forecaster has a history: error score, comparison with the AI rival and with the historical frequency. The sample size is always shown, and under 20 questions it says Provisional. LIVE and DEMO are never mixed." |
| 2:35–2:55 | **Guía**, then the repo and the contract in the explorer | "praev: anticipate what matters. People seal what they believe before it happens, and anyone can verify who was right. Today it runs on Stellar Testnet, with no betting and no custody. The code and the contract are public." |

## Casos que ya existen (verificados hoy, responden 200)

- DEMO resuelto: `/q/ebbc4982-f6a8-4d82-9caf-97a41ef44fae` y su verificador `/verify/ebbc4982-…`
- LIVE resuelto (tipo de cambio, BCRP): `/verify/023c01c3-9a87-4e4d-a7ff-6d72d2dc3e9a`
- LIVE resuelto (lluvia en Chulucanas, SENAMHI): `/verify/f5e1622e-54fa-4594-be03-528f5d5987b1`. No tenía pronósticos sellados: dilo así.
- Historial: `/makers?modo=DEMO`

## Texto para YouTube (English)

**Title:** praev: verifiable forecasts, sealed before they happen (Stellar Testnet)

**Description:**
```
praev is a public track record for forecasters. People, and an AI rival, seal their probability and reasons on Stellar before an event; an official source agreed in advance decides the outcome; anyone can verify who was right.

No betting and no custody. Everything runs on Stellar Testnet.

App: https://praev.vercel.app
Code: https://github.com/devmondoss/praev
Contract (Testnet): https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X
Reviewer guide (English): https://github.com/devmondoss/praev/blob/main/docs/reviewer-guide-en.md
```

## Si lo grabas esta noche

1. Graba en el móvil o con el navegador en vista móvil, 1080p, texto legible.
2. Wallet en Testnet, con XLM y probada **antes** de grabar.
3. Súbelo como video nuevo (no reemplaces el Short entregado a Codember sin decidirlo) y enlázalo en el README.
4. Prueba el enlace en una ventana privada.

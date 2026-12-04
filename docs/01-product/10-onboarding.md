# Introducción de la primera visita

**Estado:** P0; implementada (1 dic, ADR-036) · **Versión:** 1.3 · **Fecha:** 2026-12-04

Al abrir praev por primera vez aparece un diálogo con un carrusel de cuatro pasos. Reemplaza al párrafo de aviso que vivía en el pie de todas las páginas: el aviso legal ahora es el último paso y el pie solo conserva enlaces.

| Paso | Título | Idea |
|---|---|---|
| 01 | Anticipa lo que importa | El Radar reúne preguntas con fecha de cierre y fuente oficial |
| 02 | Sella tu tesis | La tesis se sella en Stellar antes del cierre; nadie puede copiarla ni cambiarla |
| 03 | Se resuelve con la fuente | Al cierre se revela y se resuelve con la fuente pactada; así nace el historial |
| 04 | Antes de empezar | «praev no es una casa de apuestas ni reemplaza comunicados oficiales. Las preguntas DEMO son información de prueba. Todo funciona en Stellar Testnet.» |

## Comportamiento

- Se abre sola solo si no hay marca `praev-onboarding-v1` en `localStorage`. «Omitir» y «Entendido» (último paso) la guardan; cerrar con Escape o fuera del diálogo también.
- El pie tiene el enlace **Cómo funciona**, que la vuelve a abrir. Es la forma de releer el aviso legal.
- Si el almacenamiento está bloqueado (modo privado), el cierre se recuerda en memoria durante la sesión; una recarga la vuelve a mostrar. Nunca se rompe la página.
- En el servidor el diálogo siempre está cerrado y se abre tras hidratar, así no hay parpadeo ni desajuste.
- Carrusel con `scroll-snap` nativo (se desliza con el dedo), botones Siguiente/anterior, puntos clicables y contador `// PASO 02 / 04`. Respeta «reducir movimiento». Foco atrapado y Escape cierran gracias al Dialog de shadcn (Radix); el carrusel declara `aria-roledescription` y cada paso «N de 4».
- Los textos no llevan cifras ni porcentajes (un test lo comprueba) y el último paso conserva las frases legales (un test las comprueba).

## Código

`src/lib/onboarding.ts` (contenido y almacén puros, probados en `tests/unit/onboarding.test.ts`), `src/components/onboarding/` (carrusel y enlace del pie) y `src/components/ui/dialog.tsx` (shadcn).

## Pendiente de verificar a mano

Lector de pantalla, zoom 200 % y comportamiento táctil real del deslizamiento; hasta entonces no se declaran cumplidos (08-copy-accessibility).

## Primeros pasos: la tarea siguiente (1 dic, ADR-037)

El carrusel explica *qué es* praev; la tarjeta **Primeros pasos** del Radar dice *qué hacer ahora*. Enseña una sola tarea con su botón y un enlace al lugar exacto donde se hace; «Ver los N pasos» despliega la lista completa.

| Paso | Qué hace la persona | Se marca hecho cuando |
|---|---|---|
| 1 Conecta tu wallet | Botón «Conectar wallet» (abre el selector del kit; solo da la dirección) | hay una wallet conectada en esta pestaña |
| 2 Consigue XLM de prueba | Enlace a Friendbot con su dirección, o «Ya tengo XLM» | pulsa uno de los dos, o ya selló una tesis |
| 3 Sella tu primera tesis | Enlace a `/q/[id]#tu-tesis` de la DEMO abierta que cierra antes (si no hay, la LIVE; si no, a la lista) | hay un recibo de sellado guardado en este navegador |
| 4 Comprueba una prueba | Enlace a `/verify/[id]` de una pregunta resuelta (real primero); si no hay ninguna, el paso no se muestra | abre el verificador |

- **Datos:** solo en el navegador (`praev.guide.v1` y los recibos que ya guarda el formulario). Sin cuentas ni seguimiento. «Ocultar» la guarda como oculta; el pie tiene **Primeros pasos**, que la vuelve a mostrar. En el servidor no se pinta (aparece tras hidratar) para no parpadear a quien ya la ocultó. Sin almacenamiento, las marcas viven en memoria.
- **Wallet compartida:** `src/lib/wallet-session.ts` (puro) + `src/components/wallet/use-wallet.ts`. La cabecera, la guía y los formularios de tesis y de propuesta leen la misma sesión. Solo vive en memoria: tras recargar hay que volver a conectar (conectar no autentica). El botón de la cabecera conecta directo (el selector del kit trae su propio modal, por eso no abrimos otro encima) y abre un diálogo con la dirección, copiar, XLM de prueba y desconectar, o con el motivo si falla.
- **En el formulario de tesis:** barra «1 Conecta · 2 Completa · 3 Firma» y, arriba, un aviso con el botón de conectar mientras no haya wallet. En el detalle de una pregunta abierta, el botón «Participar: sellar mi tesis» baja al formulario.
- **Textos:** no prometen dinero ni premios (un test lo comprueba).
- **Código y pruebas:** `src/lib/guide.ts`, `src/components/guide/`, `tests/unit/guide.test.ts`, `tests/unit/wallet-session.test.ts`; la elección de preguntas en `guideTargets` (`src/lib/radar.ts`, `tests/unit/radar.test.ts`).
- **Pendiente de verificar a mano:** el recorrido completo con una wallet real y lector de pantalla.

## Recuperación de la sesión y fondos automáticos (2 dic, ADR-038)

Sustituye las filas de wallet y fondos de la tabla anterior; los pasos 3 y 4 siguen.

- **Sesión que vuelve sola:** el kit de wallets ya guarda en el `localStorage` de la persona la dirección y la wallet usada. Al abrir cualquier página, `WalletBoot` (en `layout.tsx`) lee esa dirección con `rememberedAddress()` (sin cargar el kit) y la deja como sesión. No hay selector ni servidor de por medio; **Desconectar** la borra. Si la persona cambió de cuenta en la extensión, la firma lo avisa y basta reconectar. En una wallet bloqueada, la extensión pide la clave al firmar.
- **Fondos:** `src/lib/funding.ts` lee la cuenta en Horizon testnet desde el navegador (200 → saldo, 404 → sin fondos, cualquier otro fallo → «desconocido», nunca «sin fondos») y pide XLM a Friendbot. Se relee al conectar, al restaurar, al volver a la pestaña mientras no haya fondos y tras pedirlos. Así el paso «Pide XLM de prueba» se marca solo si la cuenta ya tiene saldo, y el botón lo pide dentro de la página (sin pestañas nuevas). «Ya tengo XLM» solo aparece si Horizon no respondió.
- **Resultado:** quien ya usó praev abre la página y la guía le muestra directamente «3. Sella tu primera tesis».
- **Pregunta recomendada:** la LIVE abierta que cierra antes; solo si no hay ninguna, una DEMO. Los textos de la guía ya no hablan de «practicar».
- **Diálogo de la cabecera:** dirección, saldo, copiar y pedir XLM si hace falta, desconectar.
- **Qué guarda praev:** nada. Lo único que persiste es lo del kit y las marcas de la guía, en el navegador de la persona.
- Pruebas: `tests/unit/wallet-session.test.ts`, `funding.test.ts`, `guide.test.ts`. **Pendiente de verificar a mano:** con una wallet real, que la sesión recuperada firme y que Horizon/Friendbot respondan desde el móvil.

## Claridad de propósito y de uso (4 dic)

Problema detectado al revisar la plataforma: la portada abría con «Radar» y un contador, sin decir qué es praev ni qué hacer, y la jerga (ancla, sellar, Brier, skill) no se explicaba. Primera versión: panel largo; se descartó por exceso de texto. Versión vigente, **minimalista**, sin tocar contrato, API ni datos:

- **Portada** ([welcome.tsx](../../src/components/guide/welcome.tsx)): una frase («Pronostica lo que va a pasar.»), una línea de apoyo y dos botones: «Ver preguntas» y «Cómo funciona». No depende de la base: se ve aunque el Radar falle. Es el `h1`; el Radar pasa a `h2`.
- **Introducción** ([onboarding.ts](../../src/lib/onboarding.ts)): cuatro pasos con título de ≤ 32 y texto de ≤ 70 caracteres (el último conserva el aviso legal completo). La clave de almacenamiento pasa a `praev-onboarding-v2`, así que **reaparece una vez para todos**, también para quien ya la había cerrado.
- **Botón «?» siempre visible en la cabecera** ([HelpButton](../../src/components/onboarding/onboarding-link.tsx)), más «Cómo funciona» en la portada y en el pie: la introducción se puede volver a ver cuando se necesite.
- **Una línea «Cómo participar»** en cada pregunta ([question-guide.tsx](../../src/components/question/question-guide.tsx)), según el estado; en una DEMO avisa que no cuenta en rankings reales.
- **Tooltips «?»** ([hint.tsx](../../src/components/ui/hint.tsx), Popover de Radix: toque, clic y teclado; Escape cierra) con definiciones de una frase de una sola fuente ([glossary.ts](../../src/lib/glossary.ts)): Ancla, Selladas/Consenso y Umbral en la pregunta; Brier y Skill en Makers y en el perfil.
- Las pistas de «Primeros pasos» se acortaron.

Pruebas: `tests/unit/welcome.test.ts` fija los límites de longitud para que el texto no vuelva a crecer. Pendiente de verificar a mano: lector de pantalla y el «?» en un teléfono real. Conocido: en desarrollo, la primera visita muestra un aviso de hidratación porque el diálogo marca el resto como `aria-hidden` al abrirse; no afecta a producción ni al uso.

## Primeros pasos, cerrada por defecto (4 dic, ADR-042)

La tarjeta ocupa una fila de 44 px con el paso actual («Paso 1/4 · Conecta tu wallet») para que la primera pantalla del Radar sea de las preguntas. Al tocarla (o al llegar con `#primeros-pasos`, como hace el enlace del pie) muestra la tarea, su botón y la lista de pasos; ya no hay un segundo «Ver los N pasos». En una pregunta abierta no se muestra la línea de guía de una frase: el formulario de tesis ya lo explica y avisa si es DEMO. El botón de wallet de la cabecera sigue siempre visible.

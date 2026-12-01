# Introducción de la primera visita

**Estado:** P0; implementada (1 dic, ADR-036) · **Versión:** 1.0 · **Fecha:** 2026-12-01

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

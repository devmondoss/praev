# Sistema visual y responsive

**Estado:** P0; lectura y acciones guiadas por tarea (ADR-045) · **Versión:** 2.8 · **Fecha:** 2026-12-04

Identidad editorial, analítica, sobria. No tarjetas de apuestas, porcentajes verdes/rojos como BUY/SELL ni gráficos decorativos de precios. Tipografía (ADR-034): JetBrains Mono para todo; números tabulares. Tokens con nombres shadcn en dos temas (ADR-033; valores en `src/app/globals.css`). Oscuro: background #0F100D, card #1A1B17, foreground #F2F4EA, primary #E4FB52 (lima) con texto #12130D. Claro: background #F3F4EE, card #FFFFFF, foreground #14150F, primary #171A10 (tinta) con texto lima #E4FB52. Extras: `link` (texto de acento: lima en oscuro, #455800 en claro), warning y warning-soft. Verificar contraste WCAG AA; no depender solo de color.

Layout (ADR-034): una columna de 430 px máx. centrada en cualquier pantalla, padding 16 px, sin breakpoints de 2 o 3 columnas; el fondo de puntos solo se ve fuera de la columna. Header 56 px, cuerpo 14 (mono), etiquetas 10–12 en mayúsculas con tracking, espaciado múltiplos de 4/8, radio 4 px. Componentes shadcn/ui (Radix) copiados a `src/components/ui/`; no se agregan otras bibliotecas de UI. Tablas con scroll accesible y resumen móvil.

Estados: skeleton breve, sin dato, pendiente, fallo, demo, confirmado, invalidado. Ninguna cifra ficticia sin etiqueta. Todo campo tiene label visible, foco y mensaje de error; gráficos con tabla equivalente. No hero gigante que empuje el radar. Iconos consistentes, decoración mínima.

## Implementación (HU-26, 27 nov)

- **Tokens** en `src/app/globals.css` (`:root` + `@theme inline` de Tailwind 4). Contraste WCAG calculado por `tests/unit/visual-system.test.ts` sobre los valores reales del CSS:

| Token | sobre `bg` | sobre `surface` |
|---|---:|---:|
| ink | 15,08 | 15,80 |
| muted | 5,86 | 6,14 |
| accent | 6,52 | 6,83 |
| warning | 5,46 | 5,72 |
| focus | 5,98 | 6,26 |

  Texto blanco sobre `accent`: 6,83. Todos superan 4,5:1 (AA texto normal); el anillo de foco supera 3:1.
- **Shell** en `src/components/ui/`: header con `praev.`, Radar, Makers, Proponer, Metodología, indicador Testnet (texto + punto, no solo color) y botón de wallet deshabilitado hasta HU-30; footer con Metodología, Fuentes, repositorio y disclaimer. El ítem activo lleva `aria-current="page"` y subrayado. Con Cache Components, `usePathname` va dentro de `Suspense` para no bloquear rutas dinámicas como `/q/[id]`.
- **Accesibilidad:** enlace "Saltar al contenido", `main` enfocable, foco visible global (`:focus-visible`), objetivos táctiles de 44 px (`min-h-11`), `lang="es"`. 404 honesto en `not-found.tsx`.
- **Layout:** max 1280 px; padding 16/24/32 px en móvil/tablet/escritorio; en móvil la navegación pasa a una segunda fila sin menú JS.
- **Pendiente de verificar a mano en navegador:** ancho 360 px, zoom 200 % y lector de pantalla. No se declara cumplido hasta probarlo (08-copy-accessibility); queda en la checklist de HU-40.

## Rediseño móvil primero (1 dic, ADR-032)

Se diseña para 360–430 px y el escritorio hereda el mismo diseño con más aire (contenedor `max-w-5xl`, dos columnas de tarjetas desde 768 px). Principio: menos texto y menos opciones a la vista; lo secundario va en una hoja, no en filas.

- **Tokens:** `src/app/globals.css` define los tokens de shadcn en hex (la fuente de verdad) y los mapea con `@theme inline`. `tests/unit/visual-system.test.ts` calcula el contraste sobre esos valores, ahora también para primary-foreground/primary, secondary, accent, muted-foreground/muted, warning/warning-soft y el anillo de foco sobre todos los fondos. No hay modo oscuro en P0.
- **Navegación:** en móvil, barra inferior fija (icono + etiqueta, 64 px, respeta el área segura) con Radar, Makers, Proponer y Metodología; la cabecera queda en 56 px con la marca, «Testnet» y «Conectar». Desde 768 px la navegación pasa a la cabecera y la barra inferior desaparece. El ítem activo lleva `aria-current="page"`.
- **Radar:** título y una línea («Anticipa lo que importa.»). Control segmentado de estado (Abiertas · Por resolver · Resueltas) como enlaces, y un botón de filtros que abre una hoja inferior con Modo (Todas/LIVE/DEMO) y Categoría; el botón muestra cuántos filtros hay activos. `?estado=all` sigue válido por URL pero ya no tiene pestaña.
- **Tarjeta:** etiqueta LIVE o DEMO (siempre antes del título), fase solo si no está abierta, categoría y país; la pregunta; cierre relativo («Cierra en 5 h») con la hora PET en mono; pie con la señal breve («Sin tesis aún», «N tesis selladas», «Conteo pendiente»), la fuente (desde 640 px) y el enlace «Prueba» al explorador. Se retiraron relevancia, resumen de impacto y bloque de fuente largo; volverán en el detalle de la pregunta. Sigue sin porcentajes (test).
- **Botones:** 44 px de alto en móvil (`default`), 40 px en escritorio; los de icono, 44/40 px.
- **Pendiente de verificar a mano:** la hoja de filtros abierta, zoom 200 % y lector de pantalla (HU-26/HU-40). Las capturas de revisión del 1 dic con navegador sin interfaz cubren 390 px y 1280 px de las vistas de lectura, no la interacción.

## Estilo fintech, claro y oscuro (1 dic, ADR-033)

- **Temas:** `:root` es el claro y `.dark` el oscuro. Un script en `<head>` (layout.tsx) aplica la preferencia guardada (`praev-theme` en localStorage) o, si no hay, la del sistema, antes de pintar. `ThemeToggle` (botón redondo de la cabecera) alterna y guarda; sin almacenamiento, el cambio vale para la visita. Sin JavaScript queda el claro.
- **Por qué el relleno activo es tinta en claro:** el lima sobre marfil da 1,10:1; como estado activo no se distingue. El test `visual-system.test.ts` ahora recorre ambos temas: texto ≥ 4,5:1, pares sobre rellenos suaves, anillo de foco ≥ 3:1 y relleno `primary` ≥ 3:1 frente a background y card.
- **Radar:** cifra grande de preguntas abiertas (conteo real; «Próxima cierra en X» solo si hay una) → cuatro mosaicos (Abiertas, Por resolver, Resueltas y Modo, este abre una hoja inferior con LIVE/DEMO/Todas y su explicación) → un mosaico por categoría habilitada con su conteo (tocar el activo lo quita) → tarjetas de pregunta de bordes muy redondeados con el botón «Prueba» en el color primario. La categoría salió de la hoja de filtros.
- **Navegación móvil:** barra flotante redondeada de solo iconos; el ítem activo se ensancha y muestra su nombre. Desde 768 px vuelve a la cabecera.
- **Pendiente de verificar a mano:** la hoja de Modo abierta, el botón de tema con almacenamiento bloqueado, zoom 200 % y lector de pantalla.

## Marco móvil y cuadrícula mono (1 dic, ADR-034)

Sustituye lo dicho antes sobre tipografía, columnas de escritorio y barra flotante.

- **Marco:** `layout.tsx` envuelve todo en una columna `max-w-[430px]` con bordes laterales; en escritorio queda centrada sobre un fondo de puntos de 16 px. Cabecera pegajosa y pestañas fijas dentro de esa columna, así que en escritorio se ve y se prueba igual que en el teléfono.
- **Pestañas inferiores** (`nav-list.tsx`): cuadrícula de 4 celdas separadas por líneas, icono + nombre en mayúsculas de 10 px, siempre visibles. La activa se invierte (relleno `primary`, texto `primary-foreground`) y lleva `aria-current="page"`. Ya no hay navegación en la cabecera.
- **Tipografía:** JetBrains Mono con variable `--font-mono-main`; `font-sans`, `font-heading` y `font-mono` de Tailwind apuntan a ella. Los adornos son CSS (bordes, reglas `h-px`, cursor de bloque), no glifos de caja, porque el subconjunto latino de la fuente no los trae.
- **Cuadrícula:** el contenedor es `grid gap-px border bg-border` y cada celda `bg-background`, así los bordes se comparten y se alinean; lo usan los cuatro estados y las categorías. Secciones con regla `// TÍTULO ──── 01`. La cifra del Radar va con dos dígitos (`00`), solo tipografía: el valor no cambia.
- **Radio y sombras:** `--radius` 4 px; nada de píldoras ni sombras. Bordes `#C3C7B5` (claro) y `#34362E` (oscuro).
- **Cursor de la marca:** `.cursor-blink` parpadea y se detiene con «reducir movimiento».
- **Tarjetas de pick:** provisionales. El diseño definitivo lo aporta el equipo; hasta entonces heredan tipografía y bordes. La fuente de resolución se quitó del pie de la tarjeta (en 430 px no cabe junto a la señal) y volverá con ese diseño.
- **Pendiente de verificar a mano:** la hoja de Modo abierta en escritorio, zoom 200 % y lector de pantalla.

## Boleto de pick (1 dic, ADR-035)

La tesis se muestra como un boleto impreso de dos talones (holográfico arriba, papel abajo) con colores propios que no cambian con el tema. Es la excepción a «no tarjetas de apuestas»: no lleva cuotas, ni verde y rojo, ni probabilidad antes del cierre. La especificación completa está en `09-pick-ticket.md`.

## Marco ancho, etiquetas de tema y Radar simple (1 dic, ADR-037)

Ajusta el ancho de ADR-034; lo demás (pestañas inferiores, JetBrains Mono, cuadrícula de bordes compartidos) sigue igual.

- **Marco:** `FRAME` (`src/lib/frame.ts`) = `max-w-[430px] md:max-w-[720px] lg:max-w-[960px]`. Lo usan `layout.tsx` y `BottomNav`, así cabecera, contenido y pestañas quedan alineados. El detalle de pregunta se limita a `max-w-3xl` dentro del marco para que las líneas no se estiren.
- **Tokens de tema:** cada macro admitida tiene `--tone-*` y `--tone-*-soft` en claro y oscuro (finanzas lima, clima celeste, y un tono propio para energía, agro, pesca, logística, riesgos, salud, normas, sociedad y redes). `visual-system.test.ts` mide su contraste (≥ 4,5:1). `src/lib/category-style.ts` asigna icono, nombre corto y tono; un test exige que toda categoría habilitada tenga un tono propio y distinto, y las demás caen a neutro. `CategoryTag` pinta icono + nombre: el color nunca es la única señal.
- **Radar:** se quitaron la cifra gigante, los mosaicos de estado/modo y los de categoría. Ahora: título + una línea («8 preguntas abiertas · la próxima cierra en 4 h»), tarjeta «Primeros pasos», control segmentado de estado, una fila de etiquetas (temas con su conteo, separador, LIVE y DEMO; tocar la activa la quita) y las tarjetas. Desde 768 px las tarjetas van en dos columnas.
- **Tarjeta:** etiqueta de tema con color, LIVE/DEMO, fase si no está abierta y país; título; cierre relativo y señal breve. Toda la tarjeta es el enlace (el título lo estira con `after:absolute after:inset-0`); el icono de la prueba on-chain salió de la tarjeta y vive en el detalle. El foco se ve como contorno de la tarjeta entera.
- **Pendiente de verificar a mano:** foco con teclado y lector de pantalla sobre la tarjeta-enlace y la lista de pasos, y el conteo de etiquetas con zoom 200 %.

## Pestañas de página y filtros mínimos (2 dic, ADR-038)

- **Pestañas** (`PageTabs`): cuadrícula de bordes compartidos, 44 px de alto, la activa invertida (`primary`), pegadas bajo la cabecera (`top: 3.5rem + área segura`); los paneles inactivos se ocultan con `hidden` sin desmontarse.
- **Radar:** el estado como control segmentado y una sola fila de etiquetas de tema; sin fila de modo. Cuatro tarjetas por sección y «Ver N más».
- **Guía:** tarjeta compacta (título de una línea, frase corta, botón y «Ver los N pasos»), con barra de progreso de cuatro tramos.
- **Objetivo táctil:** botones y filas de 44 px; los enlaces secundarios de la pestaña Prueba, 36 px.

## Tarjeta de pregunta y fases (2 dic, ADR-039)

- **Pregunta:** borde lateral de 4 px del tono del tema (`TONE_ACCENT`), recuadro de icono tintado (`EventIcon`, 44–48 px) y título de 17–20 px; la franja inferior usa `bg-muted/60`.
- **Fases del formulario:** indicador de tres celdas de borde compartido (actual invertida, hechas con marca, futuras atenuadas), 44 px de alto; botones «Atrás» y «Siguiente» de 44 px.

## Auditoría móvil (4 dic, ADR-042)

Auditada en producción a 360 y 390 px con un navegador sin interfaz (Playwright): sin desbordes horizontales en las seis rutas públicas. Se corrigió lo que sí fallaba, sin tocar el diseño:

- **La acción, primero:** «Primeros pasos» es una fila de 44 px (paso actual y flecha); la tarea y la lista completa se abren al tocarla. En una pregunta abierta se oculta la línea de guía y el título «Tu tesis» pasa a ser solo para lectores de pantalla (las fases ya dicen «1. Estimación · 2. Razones · 3. Firma»). Cabecera de pregunta con padding de 12 px, icono de 40 px y título de 18 px; celdas de cifras más compactas. Medido con un componente de prueba a 390 px: el campo de probabilidad queda a ~470 px del borde superior (antes ~725 px).
- **Objetivo táctil de 44 px** (sustituye los 36 px de ADR-038): botones `sm` (44 px en móvil, 36 px desde 768 px), etiquetas de tema, control de estado, puntos del onboarding, enlaces del pie y de Metodología/Verificar con `min-h-11`; el «?» del glosario, el logo, «Volver» y «Desconectar» ganan zona de toque con `.tap-44` (`globals.css`: un pseudo-elemento de al menos 44 × 44 px centrado, sin cambiar el aspecto); el deslizador mide 44 px de alto.
- **Texto mínimo de 11 px** en toda la app (etiquetas de la barra inferior, Testnet, cifras, contadores). Excepciones: el boleto de pick (objeto impreso) y el panel local de operación.
- **Teclado:** `TypingWatch` marca `<html data-typing="true">` mientras un campo de texto tiene el foco y la barra inferior se oculta (`[html[data-typing=true]_&]:hidden`); casillas, botones y el deslizador no cuentan. Al pasar de fase, el título recibe `scroll-mt-28` para no quedar bajo la cabecera y las pestañas pegajosas.
- **Guardas:** `tests/unit/mobile-ux.test.ts` impide textos menores de 11 px, botones menores de 44 px y la pérdida de `.tap-44` o de la barra oculta.
- **Pendiente de verificar a mano:** teclado real en iOS y Android (el comportamiento de la barra fija con el teclado varía por navegador), firma con wallet en un teléfono, zoom 200 % y lector de pantalla. La verificación en navegador cubrió los componentes cambiados con un lienzo de prueba, no el flujo completo con datos ni con wallet.

## Lectura clara y ayuda junto a la tarea (4 dic, ADR-045)

Esta es la guía visual vigente para los cambios de lectura; las secciones anteriores conservan el registro de decisiones previas.

- **Tipografía:** texto y títulos con una familia proporcional del sistema. JetBrains Mono se reserva para números, fechas, direcciones, hashes y datos técnicos.
- **Jerarquía:** una acción principal y el contexto necesario aparecen primero. Ayuda de detalle se presenta en controles desplegables; la información de prueba y las limitaciones permanecen visibles cuando afectan a la decisión.
- **Formas:** las tarjetas y los grupos de información usan radios suaves (`--radius: 0.75rem`) y títulos en caja normal. Se quitan los adornos de terminal como `//` y las mayúsculas con tracking cuando no aportan significado.
- **Móvil primero:** el marco, las pestañas inferiores y los objetivos táctiles de 44 px se conservan. Los controles plegables mantienen una acción visible para abrir y cerrar su contenido.
- **Catálogo amplio:** búsqueda por título, evento, categoría, país, fuente y contexto; la categoría abre eventos con conteos. Búsqueda y filtros son controles GET que conservan el estado en la URL y funcionan sin JavaScript.
- **Contraste y estado:** no cambian tokens, significado LIVE/DEMO ni las etiquetas de estado. El color no sustituye el texto.

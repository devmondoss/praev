# Sistema visual y responsive

**Estado:** P0; shell y Radar rediseñados móvil primero (ADR-032) · **Versión:** 2.0 · **Fecha:** 2026-12-01

Identidad editorial, analítica, sobria. No tarjetas de apuestas, porcentajes verdes/rojos como BUY/SELL ni gráficos decorativos de precios. Tipografía (ADR-032): Bricolage Grotesque para títulos y marca, Instrument Sans para texto, Geist Mono para datos (fechas, fuentes, hashes); números tabulares. Tokens con nombres shadcn: background #F8FAFA, card #FFFFFF, foreground #172526, muted-foreground #526568, primary #12665A, border #DCE5E4, ring #205CC0, warning #9A5500; suaves: muted #EEF3F2, secondary/accent #E4F0ED, warning-soft #FDF0DC. Verificar contraste WCAG AA; no depender solo de color.

Layout escritorio max 1280px, padding 32px, grid 12 columnas gap 24; detalle 8/4. Tablet 24px y 2 columnas; móvil 16px, una columna; breakpoint 768/1024. Header 64px, títulos 32/24, cuerpo 15–16, etiquetas 12–13, espaciado múltiplos de 4/8, radios 8–12. Componentes shadcn/ui (Radix) copiados a `src/components/ui/`; no se agregan otras bibliotecas de UI. Tablas con scroll accesible y resumen móvil.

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

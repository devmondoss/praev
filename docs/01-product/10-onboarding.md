# Orientación y ayuda en contexto

**Estado:** P0; una orientación breve y ayuda junto a cada tarea (ADR-045) · **Versión:** 2.0 · **Fecha:** 2026-12-04

El onboarding da contexto; la interfaz enseña a usar cada parte cuando llega el momento. La primera visita muestra un diálogo de una sola pantalla. El Radar, el detalle de una pregunta, la propuesta, el historial y la verificación explican su siguiente acción dentro de la propia pantalla.

## Primera visita

El diálogo conserva el aviso obligatorio y aclara tres cosas: se puede explorar sin wallet, la wallet solo se necesita para firmar un pronóstico y los ejemplos DEMO son datos de prueba. No presenta todos los pasos del producto en una serie de diapositivas.

| Elemento | Texto o comportamiento |
|---|---|
| Título | «Explora primero. Pronostica cuando quieras.» |
| Propósito | Personas y sistemas de IA pronostican antes del cierre; después se comprueba el resultado y el registro. |
| Límite | «praev no es una casa de apuestas ni reemplaza comunicados oficiales. Las preguntas DEMO son información de prueba. Todo funciona en Stellar Testnet.» |
| Acción | «Explorar preguntas» cierra la orientación y deja a la persona en el Radar. |

## Comportamiento

- Se abre en la primera visita sin la marca `praev-onboarding-v3`. Cerrar el diálogo guarda la marca en `localStorage`.
- «Cómo funciona» en la portada, el encabezado y el pie vuelve a abrirlo. La ayuda larga está en **Guía**, y la explicación breve de cada decisión aparece junto a su control.
- Si el almacenamiento está bloqueado, el cierre se conserva en memoria durante la sesión. La página sigue funcionando.
- El diálogo usa el componente accesible `Dialog`: foco atrapado, Escape y retorno de foco. No hay carrusel ni controles de pasos.
- Se puede recorrer el producto, abrir preguntas resueltas y usar el verificador sin conectar una wallet. La wallet se pide al firmar.

## Ayuda según la tarea

- **Radar:** propósito en una frase, filtros simples y acceso directo a un caso resuelto. Los ejemplos DEMO explican que sus datos no cuentan en rankings LIVE.
- **Pronóstico:** la pantalla organiza la entrada en estimación, razones y revisión/firma. Los campos opcionales quedan plegados; la wallet se solicita al firmar.
- **Propuesta:** agrupa el formulario en la pregunta, la decisión y cómo comprobarla; el motivo de la firma aparece junto al botón.
- **Historial:** las métricas principales se ven primero. Las comparaciones, la calibración y los términos técnicos se abren si hacen falta.
- **Verificación:** muestra primero si el registro coincide. Los chequeos técnicos, el contrato y el JSON quedan disponibles en un detalle.
- **Glosario:** una sola frase para Ancla, Consenso, Sellar, Brier, Skill y otros términos. Se abre con toque, clic o teclado.

## Wallet y datos

La sesión de Stellar Wallets Kit puede recuperarse desde la información guardada por el propio kit en el navegador. PRAEV no almacena la wallet en su base de datos. La conexión no autentica ni mueve dinero; la firma ocurre al confirmar una propuesta o pronóstico. XLM y Stellar Testnet son de prueba.

## Código y revisión

- Contenido y estado: `src/lib/onboarding.ts`; vista: `src/components/onboarding/onboarding.tsx`.
- Ayuda de uso: `src/components/guide/getting-started.tsx`; reapertura desde `src/components/onboarding/onboarding-link.tsx` y `src/components/guide/guide-link.tsx`.
- El test existente de onboarding mantiene el aviso obligatorio y verifica que la orientación tenga una sola pantalla: `tests/unit/onboarding.test.ts`.
- Sigue pendiente revisar con lector de pantalla y teclado móvil reales. No se declara completada esa revisión manual.

## Sin modal automático (4 dic, ADR-046)

La orientación **no se abre sola** en la primera visita: tapaba el titular y el aviso «sin apuestas» solo se leía al final. Ahora el aviso vive siempre a la vista en la portada (franja «Sin apuestas · Fuentes oficiales · Stellar Testnet» y «Nadie pone dinero sobre un resultado»; textos en `src/lib/welcome.ts`). El cuadro con el aviso legal completo se abre a pedido con «Cómo funciona» o el «?» de la cabecera. `createOnboardingStore()` ya no guarda marca en `localStorage`; `tests/unit/onboarding.test.ts` exige que nazca cerrado.


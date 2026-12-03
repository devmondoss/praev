# Tus tareas para cerrar y entregar praev (jueves 3 dic)

**Para:** el integrante inscrito (tú). **Fecha:** jueves 3 dic 2026, hora de Lima. **Plazo oficial:** viernes 4 dic, 23:59 PET. **Tu plan:** pulir por la mañana, grabar y entregar por la tarde-noche de hoy; el viernes no se toca.

Este documento lista **solo lo que yo (el agente) no puedo hacer**: tareas que necesitan tu wallet, tus cuentas, tu teléfono, tu voz o tu decisión. Cada bloque dice qué hacer, qué deberías ver y qué hacer si falla. Marca las casillas a medida que avances.

---

## 0. Dónde estamos (para que no dudes de lo que ya está)

| Cosa | Estado | Dónde comprobarlo |
|---|---|---|
| Producción | En línea | https://praev.vercel.app (salud: `/api/v1/health` responde `ok`) |
| Repo | Público, `main` al día (commit `72f0ed7`) | https://github.com/devmondoss/praev |
| Contrato | Vigencia renovada hoy (~31 días) | `CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X` en [stellar.expert](https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X) |
| Primera resolución LIVE con datos reales | Hecha hoy: lluvia en Chulucanas (2 dic), SENAMHI → **SÍ**, total 109 | https://praev.vercel.app/verify/f5e1622e-54fa-4594-be03-528f5d5987b1 (todos los chequeos en «Correcto») |
| Tests | 380 de Vitest + 26 de Rust en verde | `docs/08-quality/03-tests.md` |
| Commit diario de hoy | Ya hecho (1 punto de constancia) | `git log --oneline -3` |

**Lo que NO está probado y por eso es tu prioridad:** firmar con una wallet real (extensión del navegador). Yo solo lo probé con una wallet simulada. Todo el valor del flujo depende de esto.

**Ten presente:** la pregunta de lluvia resuelta **no tenía ninguna tesis sellada**, así que no puntuó a nadie. Esa es la verdad y así se dice en el video. El puntaje (Brier) se muestra con la pregunta DEMO.

---

## 1. Línea de tiempo sugerida de hoy

| Hora (Lima) | Qué | Bloque |
|---|---|---|
| Ahora – 10:30 | Wallet lista y fondeada | §2 |
| 10:30 – 11:15 | Firmar una tesis real + probar `/proponer` | §3 y §4 |
| 11:15 – 11:45 | Clave de OpenRouter en `.env.local` y avisarme | §5 |
| 11:45 – 12:15 | Completar README (equipo), pedir hito en el Hub | §6 y §7 |
| 12:15 – 13:30 | Invitar makers, prueba en teléfono, pulido | §8 y §9 |
| 14:00 – 16:00 | Avisarme para la verificación final; ensayar y grabar el video | §10, §11 y §12 |
| 16:00 – 19:00 | Subir el video, probar el enlace en ventana privada | §12 |
| Antes de las 21:00 | Entrega en APEX y captura de la recepción | §13 |

Si algo se atrasa, el orden de prioridad es: **§3 (firma real) → §13 (entrega) → §12 (video) → §6 (equipo) → todo lo demás**.

---

## 2. Preparar la wallet (≈10 min)

- [ ] Abre tu extensión de wallet Stellar (Freighter/Varial, xBull, Albedo, Lobstr o Hana).
- [ ] **Cámbiala a Testnet.** Debe decir «Testnet» en la propia wallet. Si dice «Public/Mainnet», praev bloquea la firma a propósito.
- [ ] Usa una cuenta **de prueba**. praev nunca te pide frase semilla ni clave secreta; si algo te las pide, ciérralo.
- [ ] Fondéala: https://lab.stellar.org/account/create → pega tu dirección pública (empieza con `G…`) → *Fund account with Friendbot*. Son XLM de mentira de testnet.
- [ ] En praev también puedes tocar el aviso «cuenta sin fondos» y fondearla desde ahí; es lo mismo.
- [ ] Verifica el saldo en la wallet (debe mostrar ~10 000 XLM de testnet).

**Si no aparece la wallet:** prueba otra extensión, recarga la página, o abre `praev.vercel.app` en una ventana normal (no privada, porque algunas extensiones no corren en privado).

---

## 3. Firmar una tesis real (la prueba más importante) (≈20 min)

### 3.1 Elige la pregunta
Preguntas LIVE que todavía cierran en el futuro (hora de cierre en Lima):

| Pregunta | Cierra |
|---|---|
| Tipo de cambio BCRP 4 dic | hoy 3 dic, 18:00 |
| Lluvia Chulucanas 4→5 dic (`49ffbd2a…`) | 4 dic, 00:00 |
| Lluvia Chulucanas 5→6 dic (`49184a6c-6331-46f7-8167-ba4f367fe6ad`) | 5 dic, 00:00 |
| Lluvia Chulucanas 6→7 dic (`3264f22c-cc16-48f8-8f37-ae062b4324b1`) | 6 dic, 00:00 |
| …y más, hasta el 17 dic | |

**Recomendación:** usa `49184a6c-6331-46f7-8167-ba4f367fe6ad` (https://praev.vercel.app/q/49184a6c-6331-46f7-8167-ba4f367fe6ad). Cierra el 5 dic, así no se te cierra mientras grabas el video. Las preguntas cuyo cierre ya pasó (por ejemplo la de lluvia del 3 dic) ya no muestran el formulario: es normal.

### 3.2 Paso a paso
1. Abre la pregunta. Verás pestañas; entra en la de la tesis.
2. **Fase 1 · Estimación.** Pon tu probabilidad de SÍ (botones rápidos, número grande o deslizador). Toca *Siguiente*.
3. **Fase 2 · Razones.** Añade hasta tres factores (↑ sube / ↓ baja) y qué te haría cambiar de opinión. Toca *Siguiente*.
4. **Fase 3 · Firma.** Revisa el resumen (cada fila tiene *Editar*). Toca **Conectar wallet** y acepta en la extensión.
5. Toca **Firmar y sellar tesis**. La wallet abrirá una transacción: **comprueba que diga Testnet** y firma.
6. Espera la confirmación (puede tardar unos segundos; no cierres la pestaña).
7. **Descarga el recibo.** Contiene tu sal; sin él no podrías revelar tu tesis si praev fallara.

### 3.3 Qué deberías ver (criterio de «funciona»)
- [ ] La pantalla muestra el estado **confirmado** con un enlace al explorador.
- [ ] Abres ese enlace en stellar.expert y la transacción figura **SUCCESS**.
- [ ] Recargas la pregunta y dice «1 tesis sellada» (sin revelar tu probabilidad antes del cierre).
- [ ] Si recargas la página, la wallet sigue conectada (la sesión se restaura).
- [ ] Tu perfil existe en https://praev.vercel.app/makers/TU_DIRECCION (sin puntaje aún, porque la pregunta no se ha resuelto).

### 3.4 Si falla
Guarda **captura de pantalla + texto exacto del error + el paso donde ocurrió**, y pásamelo. No reintentes diez veces: algunos fallos (por ejemplo «sin fondos» o «red equivocada») se ven al primer intento. Errores que ya manejamos: cuenta sin fondos, wallet en la red equivocada, rechazo de la firma, transacción pendiente. Cualquier otro mensaje nuevo me sirve para corregirlo.

---

## 4. Probar `/proponer` (firma de mensaje) (≈10 min)

1. Abre https://praev.vercel.app/proponer.
2. Conecta la wallet (Testnet).
3. Escribe una propuesta corta de pregunta (una decisión real: por ejemplo, quien paga en dólares).
4. Firma el **mensaje** (no es una transacción; no cuesta nada).
5. [ ] Debe confirmarse como «propuesta recibida». Anota el texto que ves.

**Si falla:** mismo procedimiento que en §3.4. Esta pantalla sirve para el minuto 0:25–0:50 del video.

---

## 5. Clave de OpenRouter (≈10 min)

Sin esto, el rival de IA **no corre de verdad** y el README lo declara así. Con la clave, puedo generar el resumen de evidencia (brief) y el pronóstico de la IA y mostrarlos en el video.

1. Crea o abre tu cuenta en https://openrouter.ai y genera una clave en *Keys* (algo como `sk-or-…`). Pon un límite de gasto bajo.
2. Abre el archivo `.env.local` de la raíz del repo, en tu editor.
3. Rellena **solo estas dos líneas** (ya existen vacías):
   ```
   OPENROUTER_API_KEY=sk-or-…tu clave…
   OPENROUTER_MODEL=el-id-del-modelo-tal-como-aparece-en-openrouter.ai/models
   ```
4. Guarda. **No pegues la clave en el chat, ni en un commit, ni en un video.** `.env.local` está ignorado por git.
5. Escríbeme solo «clave puesta». Yo corro `npm run agent:brief -- <id>` y `npm run agent:forecast -- <id>` sobre la pregunta que elijas y reviso el resultado antes de sellar nada.

**Si hoy no la consigues:** no pasa nada. Entrega igual; el README ya dice que el rival de IA real quedó pendiente y no se vende como hecho.

---

## 6. Completar el README: equipo (≈5 min)

El README, línea 242, tiene la tabla del equipo con «Por completar» en el nombre y el rol:

```
| Por completar | [@devmondoss](https://github.com/devmondoss) | Por completar |
```

La entrega pide el equipo. Dime **dos datos** y lo edito y lo subo yo:
- Tu **nombre** tal como quieres que aparezca.
- Tu **rol** (por ejemplo: «Producto, backend y Stellar»).

(Si prefieres editarlo tú: cambia esas dos celdas, `git add README.md`, commit con tu identidad, sin trailers de herramientas, y `git push origin main`.)

**Verifica además que tu correo de git está vinculado a tu GitHub** (`git config user.email`): el Hub solo cuenta commits de `main` cuyo autor coincida con el GitHub inscrito.

---

## 7. Hub Codember: pedir el hito «Stellar testnet» (≈10 min)

El Hub es https://stellar.mintedinpe.com/codember. Los hitos se revisan una vez cada uno por la organización: funcionalidad (5 pts), integración Stellar en testnet (10 pts), pruebas/documentación/demo (5 pts).

- [ ] Entra con tu cuenta inscrita y pide el hito de **integración Stellar en testnet**.
- [ ] Adjunta evidencia que ya existe (copia y pega):
  - Contrato: `CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X` → https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X
  - Resolución LIVE de hoy: https://stellar.expert/explorer/testnet/tx/ef294b79045bc68a633d579898ba3f7b57fd4914fff1bfb511a5e2ba0a80c7c9
  - Verificación pública: https://praev.vercel.app/verify/f5e1622e-54fa-4594-be03-528f5d5987b1
  - Tu **tesis firmada con wallet real** (la del §3), cuando la tengas: es la mejor evidencia.
  - Ciclo DEMO completo (con tx de crear, sellar y resolver): sección «Evidencia verificable» del README.
- [ ] Si el formulario pide algo que no conozco, copia el texto del campo y pregúntame.
- Cuando tengas las pruebas/documentación/demo cerradas (video + README), pide también ese hito.

No tengo acceso al Hub, así que no sé el formato exacto del formulario; esto es lo que conviene adjuntar.

---

## 8. Invitar a 2–3 personas a sellar una tesis (≈15 min)

Por qué: hoy todas las tesis son de cuentas técnicas. Con 2–3 personas reales, el perfil y el consenso dejan de ser teóricos. **No inventes ni prometas resultados**; solo diles que prueben.

1. Escoge 2–3 personas que tengan un teléfono o computador con wallet (o que puedan instalarla en 5 minutos).
2. Envíales este mensaje (ajústalo a tu estilo):

   > Estoy presentando **praev** en el Stellar Codember: personas reales sellan su pronóstico antes de que pase, y cualquiera puede verificar quién acertó. ¿Me ayudas 5 minutos? No mueve dinero real (red de pruebas) y praev nunca pide tu frase semilla.
   > 1) Lee la guía corta: https://github.com/devmondoss/praev/blob/main/docs/01-product/11-maker-guide.md
   > 2) Entra a https://praev.vercel.app/q/49184a6c-6331-46f7-8167-ba4f367fe6ad (lluvia en Chulucanas), pon tu probabilidad y firma con tu wallet en **Testnet**.
   > 3) Mándame una captura del recibo.

3. [ ] Anota quién firmó. En el video, di solo lo que ocurrió («N personas distintas sellaron»), no más.

Si nadie firma antes del video: no pasa nada; di la verdad (una sola cuenta real más las de prueba).

---

## 9. Prueba en el teléfono y pulido (≈30–45 min)

Abre https://praev.vercel.app en tu teléfono (idealmente con la wallet móvil, si la tienes) y recorre:

- [ ] **Radar** (`/`): tarjetas con icono de evento y borde de color; etiqueta LIVE/DEMO visible; se lee sin desbordamiento a 360 px de ancho.
- [ ] **Una pregunta**: el título es lo que más resalta; las pestañas funcionan.
- [ ] **Tesis en tres fases**: botones *Atrás/Siguiente* alcanzables con el pulgar, teclado numérico para la probabilidad.
- [ ] **Tema claro y oscuro**: cámbialo con el botón del encabezado y comprueba contraste.
- [ ] **Zoom al 200 %** (ajustes del navegador): nada se corta, nada se sobrepone.
- [ ] **Lector de pantalla** (VoiceOver o TalkBack) en el Radar y en una pregunta: que lea títulos, el estado DEMO/LIVE y los botones. Si algo suena raro, anótalo.
- [ ] **Verificar** (`/verify/f5e1622e-…`): todos los chequeos terminan en «Correcto» (tarda unos segundos).

Qué me pasas: lista de cosas que se ven mal con captura. Yo las corrijo. **Pero no abras cambios grandes hoy:** solo defectos reales; cualquier cosa nueva puede romper lo que ya está estable.

---

## 10. Cuándo avisarme y qué corro yo

Avísame cuando termines §3–§5 y antes de grabar. Yo hago:

| Qué | Comando / acción |
|---|---|
| Resolver lo vencido (incluida el tipo de cambio del 2 dic cuando el BCRP lo publique) | `npm run ops:daily -- --yes` |
| Brief y pronóstico de IA con la clave | `npm run agent:brief -- <id>` y `npm run agent:forecast -- <id>` |
| Renovar la vigencia del contrato | `npm run contract:extend` |
| Verificación final de producción | rutas principales y `/api/v1/health` |
| Clon limpio del último commit (instalar, lint, typecheck, tests, build) | verificación completa |
| Corregir el README (equipo) y subirlo | tras darme tus datos |

**Mantén tu máquina encendida con el keystore** de Stellar (cuentas curator, resolver y agent) hasta enviar la entrega: yo las necesito para estos comandos.

---

## 11. Antes de grabar el video

- [ ] Wallet en **Testnet** con XLM, ya probada en §3 (no pruebes la primera firma frente a la cámara).
- [ ] Ya tienes un **recibo descargado** y una tesis confirmada.
- [ ] Ventana de navegador limpia, sin pestañas personales; tema claro (más legible) y zoom al 100–110 %.
- [ ] Resolución 1080p, micrófono cercano, sin ruido.
- [ ] Una nota con el guion (§12) delante.
- [ ] Cierra notificaciones.

---

## 12. El video (≤ 3 min)

**Reglas:** máximo 3:00. Habla claro. No edites para fingir confirmación de red: si la firma tarda, deja la espera real. **No digas** que praev «ganó», que hay clientes, ingresos o impacto medido, ni que hay personas reales usando el perfil si no es verdad.

| Tiempo | Qué muestras | Dónde | Qué dices (idea) |
|---|---|---|---|
| 0:00–0:25 | Radar con tarjetas LIVE y DEMO | `/` | «Quien decide recibe muchos pronósticos y no sabe a quién creerle; quien sabe anticipar no tiene cómo demostrarlo. Una API dice qué pasó, una IA da un número; praev registra **quién anticipó bien y por qué**.» |
| 0:25–0:50 | Una propuesta firmada y una pregunta con su fuente oficial | `/proponer`, luego una pregunta de tipo de cambio | «Quien paga en dólares plantea la decisión; la regla y la fuente oficial (BCRP) se pactan antes de que ocurra el evento.» |
| 0:50–1:30 | Tesis en tres fases, firma con wallet, recibo | `/q/49184a6c-6331-46f7-8167-ba4f367fe6ad` | «Pongo mi probabilidad, mis razones, firmo con mi wallet en testnet y queda sellada. Antes del cierre solo se ve “N tesis selladas”; nadie ve mi número.» |
| 1:30–2:00 | Pregunta cerrada con tesis reveladas, consenso y rival de IA | `/q/ebbc4982-f6a8-4d82-9caf-97a41ef44fae` (DEMO) | «Al cierre se revelan las tesis y se comprueban contra su compromiso. **Esta es DEMO**, simulación técnica, sin dinero.» |
| 2:00–2:40 | Resolución LIVE real y verificación pública; perfil | `/verify/f5e1622e-54fa-4594-be03-528f5d5987b1`, `/makers?modo=DEMO` | «Esta pregunta **LIVE** de lluvia se resolvió hoy con datos oficiales de SENAMHI. Cualquiera puede recalcular los hashes y los bytes de la fuente; no tienes que confiarme. No tenía tesis sellada, por eso el puntaje de ejemplo (Brier 0,090 y 0,160) lo muestro con la DEMO.» |
| 2:40–2:55 | README y contrato en el explorador | repo + stellar.expert | «praev: anticipa lo que importa. Personas reales sellan lo que creen antes de que pase, y cualquiera puede verificar quién acertó.» |

**Sobre el oráculo, con franqueza** (si preguntan o si lo quieres decir): hoy lo hace un resolvedor explícito: calcula la regla sobre la fuente oficial, guarda los bytes exactos, ancla su hash en la cadena y el verificador los vuelve a bajar y recalcula. Un comité de resolución y las disputas son el siguiente paso, no algo que ya exista. Si no estás seguro de que los mercados de predicción actuales no cubren eventos locales, no lo afirmes.

### Subir el video
- [ ] Súbelo a YouTube (**no listado**) o a una plataforma equivalente con enlace público.
- [ ] Abre el enlace en una **ventana privada** (sin sesión): debe reproducirse.
- [ ] Anota el enlace; lo necesitas en §13.

---

## 13. Entrega en APEX (una sola vez) (≈20 min)

**Entrega única.** No la envíes dos veces. Antes de pulsar enviar, ten a mano:

| Campo | Qué poner |
|---|---|
| Nombre del proyecto | praev |
| Eslogan | Anticipa lo que importa |
| Repositorio (público) | https://github.com/devmondoss/praev |
| Demo / URL | https://praev.vercel.app |
| Video (≤ 3 min) | tu enlace público de §12 |
| Contrato en Stellar testnet | `CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X` (explorador: https://stellar.expert/explorer/testnet/contract/CD6NNKKSKPTJ33OV7Y2D6YW2BCK3GEFFSDZ6B5KQDS7EL6LGOAGIKY5X) |
| Transacciones reales | las del README («Evidencia verificable»), la resolución LIVE de hoy `ef294b79…` y tu tesis firmada del §3 |
| Verificación pública | https://praev.vercel.app/verify/f5e1622e-54fa-4594-be03-528f5d5987b1 |
| Equipo | tu nombre y rol (§6) |
| Declaración de IA / código previo | Sin código previo (checkpoint del 25 nov sin commit base). Investigación y documentación con asistencia de IA; el código en pair programming con Claude Code, revisado y commiteado por el equipo; dentro del producto, el agente usa modelos vía OpenRouter (si la clave no se puso, di que el rival de IA real quedó pendiente) |
| Limitaciones | sección «Limitaciones» del README (CSP completa, límite por IP, adaptadores de Brasil y Argentina, P&L del perfil y filtro por horizonte quedaron fuera; firma con wallet real probada solo si ya lo hiciste) |

Descripción corta sugerida (ajústala):

> praev es un mercado de anticipación **sin apuestas**: personas reales pronostican preguntas atadas a una decisión, con sus razones, y **sellan** su tesis en Stellar testnet antes del cierre. Una fuente oficial pactada de antemano (BCRP, SENAMHI) resuelve y cualquiera puede verificar quién dijo qué, cuándo y cómo se resolvió, sin confiar en nosotros. Stack: Next.js, PostgreSQL, contrato Soroban en Rust.

Después de enviar:
- [ ] Guarda la **captura de la confirmación de recepción**.
- [ ] Verifica que el repo siga público y que `main` esté al día.
- [ ] Hecho. El viernes no se toca nada.

---

## 14. Si algo sale mal (resumen rápido)

| Problema | Qué hacer |
|---|---|
| Falla la firma con la wallet | Captura + texto exacto del error; no insistas; avísame |
| La red tarda | Espera; graba la espera real; nunca simules SUCCESS |
| El Radar se ve vacío | Dímelo: puedo publicar más preguntas LIVE con `ops:daily` |
| El BCRP aún no publica el tipo de cambio | Normal: la pregunta se queda «en espera» hasta que publique; **un dato ausente nunca se convierte en NO** |
| La app no abre | Revisa `https://praev.vercel.app/api/v1/health`; si no responde `ok`, avísame |
| El Hub o APEX piden algo que no está aquí | Copia el texto del campo y pregúntame |

---

## 15. Lo que NO debes hacer

- No pegues claves, seeds ni secretos en el chat, en commits o en el video.
- No uses mainnet ni dinero real: praev es solo testnet y está bloqueado a propósito.
- No hagas cambios grandes de código hoy; solo defectos reales.
- No presentes la DEMO como dato oficial, ni la resolución de lluvia como un pronóstico acertado.
- No afirmes que ganaste ni que hay clientes o ingresos.
- No hagas push desde bots ni uses trailers de coautoría de herramientas en commits.
- No envíes la entrega dos veces.

# Definition of Done y entrega

**Estado:** Normativo P0 · **Versión:** 1.3 · **Fecha:** 2026-11-26

- [ ] Stack fijado, lockfiles, `npm ci` desde clon limpio.
- [ ] SQL migrada, schema y API probados.
- [ ] Contrato compilado, tests auth/tiempo/terminal, desplegado testnet.
- [ ] URL pública, contract ID, Wasm hash, tx create/forecast (compromiso)/resolve reales y explorer.
- [ ] Evidencia descargable, hash verificado, fixture y LIVE separados.
- [ ] Tesis humana sellada y rival de IA real, revelado al cierre, ancla, mediana, perfil del maker con n; ninguna tesis visible antes del cierre (T30).
- [ ] Preguntas LIVE de tipo de cambio resueltas (meta ≥ 20) y lluvia publicada; makers reales invitados y su número declarado.
- [ ] Propuesta de taker firmada y publicada como pregunta.
- [ ] Decision Register local, export y outcome review sin claim causal.
- [ ] UI móvil/desktop, acceso sin wallet, error states y privacidad.
- [ ] Fuente LIVE comprobada o bloqueo explícito; no falso endpoint.
- [ ] Matriz tests con PASS/FAIL/NOT RUN y logs.
- [ ] README final, equipo, declaración código/IA, demo ≤3min.
- [ ] TTL de instancia, Wasm y entradas de la demo renovado el 4 dic (ADR-020), para que sigan legibles durante la evaluación del 5–7 dic.
- [ ] Video público (YouTube no listado, Drive o Loom), enlaces probados sin sesión iniciada, una sola entrega en APEX y recepción confirmada.

No confundir un documento completo con software funcional. Completar `release-evidence.md` durante implementación con commit, timestamps, test commands, resultados, contractId, appUrl, hashes, screenshot/video y limitaciones. Si algo falta, registrar qué y por qué. No ocultar la diferencia entre resultado de fixture y desempeño real. P1 solo después de cerrar esta lista.

## Estado de la lista (2 dic, honesto)

**Hecho y comprobado:** stack y lockfiles con `npm ci` en clon limpio (T28); SQL migrada y API probados; contrato probado (26) y desplegado en testnet; URL pública, contract ID y transacciones reales; evidencia descargable con hash verificado y LIVE/DEMO separados; ninguna tesis visible antes del cierre (T30); propuesta de taker firmada en el código y probada con una firma simulada; Decision Register local; UI móvil y de escritorio sin desbordamiento a 360 px; fuentes LIVE (BCRP y SENAMHI) con adaptador y muestra real; matriz de pruebas con PASS y NOT RUN ([03-tests](../08-quality/03-tests.md)); TTL renovado el 2 dic.

**Falta y no depende del código:** firma real con una wallet (T25); un rival de IA real (espera la clave de OpenRouter); makers reales y su número declarado; las primeras resoluciones LIVE (desde el 3 dic); video público y entrega en APEX con recepción confirmada; hito «Stellar testnet» del Hub; repetir `npm run contract:extend` justo antes de entregar.

**Decidido dejar fuera del MVP:** CSP completa y límite por IP ([01-security](../08-quality/01-security.md)); adaptadores de Brasil y Argentina (sin fuente validada, no se inventa un endpoint); filtro por horizonte y P&L de decisión en el perfil del servidor.

## Operación diaria desde la app local (3 dic)

El panel **`/operacion`** (solo en el servidor local, ADR-041) activa o desactiva la ejecución automática de `npm run ops:daily -- --yes` (reconcilia, resuelve lo vencido con la cuenta `resolver` y publica LIVE por delante con `curator`), la repite cada 1, 3, 6, 12 o 24 horas, permite **simular** (`--dry-run`, no firma nada) o **ejecutar ahora** con confirmación, y muestra la última ejecución, la última simulación y su salida (sin secretos).

Cómo se activa: `PRAEV_LOCAL_OPS=1` en `.env.local` y `npm run dev` (escucha solo en `127.0.0.1`). Al arrancar el servidor, a los 30 s y luego cada minuto, el planificador revisa si ya toca. Reglas, para no suponer más de lo que hay:
- **Es un proceso de la app, no de la Mac:** si el servidor está apagado no corre nada; al prenderlo, si ya tocaba, corre a los 30 s. No hay launchd ni cron.
- Solo existe con `PRAEV_LOCAL_OPS=1` y nunca en Vercel (`VERCEL` definido lo deshabilita). En producción `/operacion` y `/api/internal/ops` dan 404.
- Usa las llaves del keystore local; no hay llaves ni planificador en Vercel.
- El estado (activada, intervalo, última corrida) se guarda en `.praev-local/ops-state.json` (ignorado por git). Un archivo ausente o inválido deja la opción **desactivada**.
- Una sola ejecución a la vez; un fallo cuenta como intento y no se repite hasta el siguiente intervalo. Una simulación no adelanta ni retrasa la corrida del día.
- Una pregunta cuyo dato oficial aún no se publicó queda en espera hasta una corrida posterior; un dato ausente nunca se convierte en NO.
- La API del BCRP alterna a veces una página HTML de barrera con el JSON: `fetchAllowlisted` reintenta (hasta 5 veces con espera creciente) y, si nunca llega JSON, falla sin interpretar nada. Las preguntas DEMO sin fixture (tipo de cambio) se omiten con aviso.

# Threat model y controles

**Estado:** P0 · **Versión:** 1.1 · **Fecha:** 2026-12-02

| Amenaza | Control | Límite residual |
|---|---|---|
| Forecaster suplanta identidad | require_auth y source account, intent validado | wallet comprometida |
| Admin reescribe score | chain append-only + recomputar Brier | puede ocultar proyección |
| Resolver miente | evidencia y hash, rol explícito, revisión | operador centralizado |
| Fuente cambia/revisa | spec congelada y raw bytes | fuente original falsa |
| Copying/Sybil | disclosure, muestra provisional, modo separado | no resuelto P0 |
| Prompt injection | evidencia como datos, sin tools firma, Zod | modelo puede fallar |
| SSRF | allowlist host exacto HTTPS, validar redirects/IP, timeout, cap | proveedor comprometido |
| XSS | render texto plano, MIME safe, CSP, escape | revisar dependencias |
| SQL injection | consultas parametrizadas, no interpolar filtros | bug de autorización |
| Replay/duplicate | contrato seq y auth host, tx intent idempotente | RPC desconocido temporal |
| Secret leak | server-only, keystore, gitignore, CI scan | exposición del operador |
| DoS | max payload, rate limits, timeout, paginación | sin garantía enterprise |

No pedir seeds ni custodiar dinero. No desplegar mainnet. No ejecutar URLs del LLM. Rate limit inicial por IP/address para prepare/submit, p.ej. 10/min propuesto; implementar capa hosting o DB, no asumir memoria serverless compartida. No construir auth empresarial; scripts operativos locales con confirmación. Mantener threat model revisado tras implementación. No afirmar auditoría externa.

## Qué controla hoy y qué se deja fuera del MVP (2 dic)

**Hoy:** cabeceras de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, HSTS, `Referrer-Policy`, `Permissions-Policy`) y una CSP mínima (`frame-ancestors 'none'`, `base-uri`, `object-src`, `form-action`); el servidor solo firma o envía lo que él mismo preparó; límite de 20 preparaciones por dirección cada 10 minutos (en la base, no en memoria); consultas parametrizadas; claves solo en el keystore local; solo testnet.

**Decisión (HU-39): no se añaden en el MVP una CSP completa ni un límite por IP.**
- *CSP completa:* Next.js y el script de tema usan scripts en línea, y el kit de wallets abre sus propias ventanas y conexiones. Una política estricta exige nonces (que vuelven dinámicas las páginas) y no se puede validar sin una extensión de wallet real; si se equivoca, **rompe la firma, que es el flujo central**. El riesgo de no tenerla es bajo: no hay sesiones ni cookies de autenticación que robar y ninguna página pinta HTML de terceros (todo es texto plano).
- *Límite por IP:* exige guardar direcciones IP (aunque sea con hash) y una tabla nueva en la base de producción. El límite por dirección ya impide el abuso económico; el abuso de lectura lo absorbe la caché pública. Queda como mejora posterior, con política de privacidad.

Riesgo residual declarado: sin CSP completa, un XSS futuro tendría más alcance; sin límite por IP, una sola persona puede crear muchas direcciones y llenar la lista de tesis. No se afirma auditoría externa.

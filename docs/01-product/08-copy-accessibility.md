# Microcopy y accesibilidad

**Estado:** P0; microcopy de cada tarea revisado con ADR-045 · **Versión:** 1.1 · **Fecha:** 2026-12-04

Texto principal ES, nombres técnicos EN donde aporten. Usar “Pronóstico”, “Probabilidad”, “Relevancia”, “Fuentes”, “Cierre de pronósticos”, “Resolución”, “Revisar decisión”. Evitar “apuesta”, “ganancia garantizada”, “comprar YES”, “verdad blockchain”, “confianza alta” sin métrica.

Mensajes: “No hay pronósticos confirmados”; “Tu transacción fue enviada; estamos comprobando el ledger”; “La fuente aún no publicó el resultado”; “Datos de demostración, no una alerta real”; “No sustituye comunicados oficiales”; “Se alcanzó el umbral definido por ti: revisa la alternativa”.

Teclado: foco visible, escape cierra modal, retorno de foco al disparador, live region para estado tx, input numérico alternativo al slider. Texto en lugar de color para todo estado. No bloquear lectura por wallet. Probar zoom 200%, ancho 360px, lector de pantalla y navegación por teclado. Validar contraste, no declararlo cumplido sin prueba.

## Criterio de interfaz (4 dic, ADR-045)

- La primera pantalla responde qué hace PRAEV y deja una acción clara para explorar. El onboarding da contexto breve; no se usa como manual.
- Cada pantalla nombra la tarea con un verbo claro y explica el control en el lugar de uso. «Continuar», «Ver más» y «Firmar» describen el efecto inmediato.
- Se priorizan palabras cotidianas: «Referencia» antes de «ancla», «Pronosticar» antes de «sellar» y «Comprobar el resultado» antes de mostrar hashes. El término técnico puede aparecer acompañado de una explicación breve.
- Los datos sensibles para interpretar el caso —LIVE/DEMO, plazo, fuente y estado de verificación— permanecen visibles. Hashes, contrato y detalles del algoritmo se pliegan, con acceso directo.
- La lectura y el verificador funcionan sin wallet. La wallet aparece en el momento de firmar; la interfaz explica qué se firmará.
- Los disclosures son botones de al menos 44 px y mantienen una acción visible tanto al abrir como al cerrar. Los controles conservan foco, nombre accesible y operación por teclado.

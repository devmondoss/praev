# Reglas oficiales y riesgos

## Lo que dicen las reglas

Fuente: [reglas de Instawards](https://stellar.gitbook.io/scf-handbook/scf-awards/instawards/official-rules) y [reglas de postulación SCF](https://stellar.gitbook.io/scf-handbook/scf-awards/official-rules-for-submissions), consultadas el 7 dic.

- Alcance concreto, relevante para Stellar, con criterios de éxito claros y realizable en 30 días o menos.
- No financian exploración vaga ni hoja de ruta de largo plazo.
- El primer Instaward suele estar entre US$1.000 y US$5.000, en XLM.
- Participación activa en un Ambassador Chapter, evaluada por el Chapter Lead. Hay que identificar a quien ayudó.
- KYC antes del desembolso.
- No se admite lo que «involve, facilitate, or promote gambling».

La página de Instawards no lista gastos prohibidos. El correo de Stellar Build no está en el repo: la tabla de abajo usa el resumen de `INSTAWARDS_PRAEV.md`.

## Claves del correo

| Riesgo | Estado | Qué hacer |
|---|---|---|
| «Solo guarda datos» | Resuelto si v2 verifica, puntúa y cuenta votos | Decir también lo que v1 ya aplica (H10) |
| Parece juego o apuestas | Sin dinero sobre el resultado, pero hay señales visibles | Ver abajo |
| Pagos a usuarios | Fuera del sprint y del presupuesto | Quitar «revenue sharing» (H12) |
| Servicios externos como núcleo | Declarados intercambiables | Sin cambios |
| Seguridad de llaves | Débil si una persona tiene todo | H6 y H7 |
| Mainnet en el presupuesto | No hay | Sin cambios |

## Señales que pueden leerse como apuestas

El revisor puede abrir la app, no solo el SOW.

| Dónde | Qué | Sugerencia |
|---|---|---|
| Portada (`src/lib/market.ts`) | «Hacer un pick», «Pedir un pick» | «Pronosticar», «Pedir un pronóstico» |
| Metodología (`src/app/methodology/page.tsx`, línea 67) | «no mueve dinero», pero hay pagos de prueba | «no pone dinero sobre ningún resultado; los pagos de prueba son de precio fijo» |
| Agradecimientos a quien pronostica | puede parecer pago a tipsters | Mantener visible «no depende de si acertó» |

Cambiar texto de la app requiere pruebas y despliegue. No se ha tocado.

## Preguntas probables

| Pregunta | Respuesta |
|---|---|
| ¿No es un mercado de predicción? | No hay posiciones, fondos en juego ni pagos según el resultado |
| ¿Quién tiene las llaves del comité? | Según la variante elegida. Nunca decir «independiente» si no lo es |
| ¿Puedo revelar solo mis aciertos? | Se ve: el perfil cuenta sellados, revelados y puntuados |
| ¿Por qué no multifirma como resolvedor? | Los votos quedan separados en el ledger y el comité no cambia sus propios miembros |
| ¿Quién lo usa hoy? | Nadie externo: los sellos son de cuentas técnicas |
| ¿Por qué un contrato nuevo? | v1 no tiene upgrade; sus transacciones quedan como historial |
| ¿Un desarrollador en 30 días? | Se quitaron timelock y disputa, y hay orden de recorte |

## Antes de enviar

- [ ] Todo en inglés.
- [ ] Los montos suman lo pedido.
- [ ] Variante del comité elegida y verdadera.
- [ ] Ninguna frase presenta v2 como ya hecho.
- [ ] T25 figura como no corrido.
- [ ] La wallet es tuya y no es una llave operativa.
- [ ] El Chapter Lead está nombrado.
- [ ] El repo abre en una ventana privada.

/**
 * Glosario en lenguaje llano para los tooltips «?». Una sola fuente para que el mismo término
 * se explique igual en toda la app. No inventa cifras: solo define conceptos del producto.
 */
export const GLOSSARY = {
  ancla: {
    term: "Ancla",
    text: "Punto de partida: con qué frecuencia pasó algo parecido en el pasado, calculado por praev. No es un pronóstico: es la referencia para saber si tu estimación aporta algo.",
  },
  tesis: {
    term: "Tesis",
    text: "Tu respuesta completa: la probabilidad que le das al SÍ, tus razones y qué te haría cambiar de opinión.",
  },
  selladas: {
    term: "Selladas",
    text: "Cuántas tesis ya se guardaron en Stellar. Su contenido está oculto hasta el cierre para que nadie copie a nadie.",
  },
  consenso: {
    term: "Consenso",
    text: "La mediana de las probabilidades reveladas al cierre: el «punto medio» de lo que creyó el grupo.",
  },
  umbral: {
    term: "Umbral",
    text: "El valor que decide la pregunta: si el dato oficial lo supera (o no, según la regla), gana el SÍ.",
  },
  sellar: {
    term: "Sellar",
    text: "Guardar una huella (hash) de tu tesis en Stellar antes del cierre. Prueba qué pensabas y cuándo, sin mostrar tu respuesta todavía.",
  },
  brier: {
    term: "Brier",
    text: "Mide el error de tus probabilidades: 0 es perfecto y 0,25 es lo mismo que decir siempre 50 %. Menor es mejor.",
  },
  skill: {
    term: "Skill",
    text: "Cuánto mejoras frente al ancla histórica. Positivo: aportas información. Cero o negativo: no superas la referencia.",
  },
  provisional: {
    term: "Provisional",
    text: "Todavía hay muy pocas preguntas resueltas para juzgar con justicia. El puntaje se muestra, pero no entra en ranking.",
  },
  testnet: {
    term: "Testnet",
    text: "La red de pruebas de Stellar: el XLM no tiene valor y nada de lo que hagas aquí mueve dinero real.",
  },
  evidencia: {
    term: "Hash de evidencia",
    text: "Huella de los datos oficiales usados para resolver. Cualquiera puede bajarlos de nuevo y comprobar que coinciden.",
  },
} as const;

export type GlossaryKey = keyof typeof GLOSSARY;

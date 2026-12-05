/**
 * Glosario en lenguaje llano para los tooltips «?». Una sola fuente para que el mismo término
 * se explique igual en toda la app. No inventa cifras: solo define conceptos del producto.
 */
export const GLOSSARY = {
  ancla: {
    term: "Probabilidad histórica",
    text: "Cuántas veces pasó algo parecido antes. Es un punto de partida, no un pronóstico.",
  },
  tesis: {
    term: "Pronóstico",
    text: "Tu probabilidad de SÍ y tus razones.",
  },
  selladas: {
    term: "Pronósticos sellados",
    text: "Pronósticos ya guardados en Stellar. Su contenido se oculta hasta el cierre.",
  },
  consenso: {
    term: "Consenso",
    text: "El punto medio de las probabilidades reveladas al cierre.",
  },
  umbral: {
    term: "Umbral",
    text: "El valor que decide la pregunta, según su regla.",
  },
  sellar: {
    term: "Sellar",
    text: "Guardar una huella de tu pronóstico en Stellar antes del cierre, sin mostrarla.",
  },
  brier: {
    term: "Brier",
    text: "Error de tus probabilidades: menor es mejor, 0 es perfecto.",
  },
  skill: {
    term: "Skill",
    text: "Cuánto mejoras frente a la probabilidad histórica. Positivo es bueno.",
  },
  provisional: {
    term: "Provisional",
    text: "Aún hay pocas preguntas resueltas para juzgar con justicia.",
  },
  testnet: {
    term: "Testnet",
    text: "Red de pruebas: el XLM no vale nada y no se mueve dinero real.",
  },
  evidencia: {
    term: "Hash de evidencia",
    text: "Huella de los datos oficiales usados; cualquiera puede recalcularla.",
  },
} as const;

export type GlossaryKey = keyof typeof GLOSSARY;

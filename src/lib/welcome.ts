/** Texto corto de la caja «Cómo participar» de cada pregunta: una línea, según el estado. */
export type QuestionGuideKind = "open" | "closed" | "resolved" | "void";

export function questionGuide(kind: QuestionGuideKind, demo: boolean): { lines: string[] } {
  const demoLine = demo ? ["DEMO: es práctica y no cuenta en rankings reales."] : [];
  switch (kind) {
    case "open":
      return { lines: ["Mira los datos, pon tu probabilidad y firma con tu wallet.", ...demoLine] };
    case "closed":
      return { lines: ["Ya cerró. Falta el dato oficial para resolverla.", ...demoLine] };
    case "resolved":
      return { lines: ["Resuelta. Comprueba todo en la pestaña Prueba.", ...demoLine] };
    case "void":
      return { lines: ["No se resolvió, así que no puntúa a nadie.", ...demoLine] };
  }
}

/** Estado de la pregunta → tipo de guía. */
export function questionGuideKind(status: string, open: boolean): QuestionGuideKind {
  if (status === "RESOLVED") return "resolved";
  if (status === "INVALID" || status === "CANCELLED") return "void";
  return open ? "open" : "closed";
}

/**
 * Franja de confianza de la portada (ADR-046): lo primero que lee un jurado o una persona nueva.
 */
export const TRUST_POINTS = ["Sin apuestas", "Fuentes oficiales", "Stellar Testnet"] as const;
export const HOME_TITLE = "¿Qué va a pasar?";

/**
 * Titular y recorrido en tres pasos (ADR-048, ADR-049): los usan la Guía y la vista previa al compartir.
 */
export const HERO_TITLE = "Pronósticos antes. Pruebas después.";
export const HERO_STEPS = [
  { title: "Pronosticas", body: "Tu probabilidad y tus razones." },
  { title: "Queda sellado", body: "Oculto hasta el cierre y sin cambios después." },
  { title: "Se comprueba", body: "Con la fuente oficial, desde tu navegador." },
] as const;

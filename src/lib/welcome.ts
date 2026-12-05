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
 * El aviso «sin apuestas» deja de vivir solo en el cuadro de «Cómo funciona».
 */
export const TRUST_POINTS = ["Sin apuestas", "Fuentes oficiales", "Stellar Testnet"] as const;
export const NO_BETS_LINE = "Nadie pone dinero sobre un resultado.";
export const WALLET_LINE = "Puedes leer y verificar sin conectar una wallet.";

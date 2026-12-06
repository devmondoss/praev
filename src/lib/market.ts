/**
 * La dinámica base de praev como un mercado de dos lados (ADR-056, compactado en ADR-057). Puro y
 * sin red.
 *
 * - Quien **hace** un pick lo sella con su wallet; a cambio suma reputación cuando la fuente
 *   oficial resuelve y puede recibir agradecimientos de monto fijo.
 * - Quien **pide** un pick propone la pregunta de su decisión y puede respaldarla a precio fijo.
 *
 * Regla de redacción (ADR-047, bases §5): nada promete dinero por acertar. Los montos salen de la
 * tabla de precios del servidor y no dependen del resultado.
 */
import { PAY_ASSETS, priceLabel } from "@/lib/pay-copy";
import type { Purpose } from "@/domain/payments/payment";

/** «10 XLM o 1 USDC» para un propósito, desde la tabla fija. */
export function priceRange(purpose: Purpose): string {
  return PAY_ASSETS.map((asset) => priceLabel(purpose, asset)).join(" o ");
}

export type MarketSide = {
  id: "hacer" | "pedir";
  title: string;
  /** Una línea: qué haces y qué obtienes. */
  sub: string;
  href: "#preguntas" | "/proponer";
};

export const MARKET_SIDES: readonly MarketSide[] = [
  { id: "hacer", title: "Hacer un pick", sub: "Pronostica y suma reputación", href: "#preguntas" },
  { id: "pedir", title: "Pedir un pick", sub: "Propón la pregunta de tu decisión", href: "/proponer" },
] as const;

/** Cómo circula un pick, de la pregunta a la reputación: cuatro palabras en una fila. */
export const PICK_FLOW = ["Se pide", "Se sella", "Se revela", "Se resuelve"] as const;

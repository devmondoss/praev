/**
 * Textos y precios que ve la persona al patrocinar o agradecer (ADR-043, ADR-047). Puro y sin
 * red. Los montos salen de la misma tabla que valida el servidor: la interfaz no los inventa.
 * Regla de redacción: ningún texto promete, sugiere ni insinúa una ganancia; el monto es fijo
 * y no depende de quién acierte.
 */
import { PAYMENT_PRICES, stroopsToAmount, type Purpose } from "@/domain/payments/payment";
import type { AssetCode } from "@/lib/stellar/assets";

export const PAY_ASSETS: readonly AssetCode[] = ["XLM", "USDC"];

/** `10.0000000` → `10`; `1.5000000` → `1.5`. */
export function trimAmount(amount: string): string {
  return amount.replace(/\.?0+$/, "");
}

/** «10 XLM» / «1 USDC», según la tabla de precios fijos. */
export function priceLabel(purpose: Purpose, asset: AssetCode): string {
  return `${trimAmount(stroopsToAmount(PAYMENT_PRICES[purpose][asset]))} ${asset}`;
}

export const PAY_COPY = {
  sponsor: {
    title: "Patrocinar esta pregunta",
    lead: "Si esta pregunta te ayuda a decidir, puedes patrocinarla. Es un pago de precio fijo a praev; no cambia cómo se resuelve ni quién acierta.",
    action: "Patrocinar",
  },
  tip: {
    title: "Agradecer este pronóstico",
    lead: "Reconoce el trabajo de esta persona. El monto es fijo y no depende de si acertó.",
    action: "Agradecer",
  },
} as const satisfies Record<Purpose, { title: string; lead: string; action: string }>;

/** Siempre visible junto al botón de pago. */
export const PAY_NOTE = "Testnet: el activo no tiene valor real. Firmas tú en tu wallet; praev no tiene tu clave ni custodia fondos.";

export type PayPhase = "idle" | "preparing" | "signing" | "submitting" | "confirming" | "confirmed" | "failed";

export const PAY_PHASE_TEXT: Record<PayPhase, string> = {
  idle: "",
  preparing: "Preparando el pago…",
  signing: "Firma en tu wallet. Revisa la red (Testnet), el monto y el destino.",
  submitting: "Enviando a Stellar…",
  confirming: "Esperando la confirmación de la red…",
  confirmed: "Pago confirmado en Stellar testnet.",
  failed: "",
};

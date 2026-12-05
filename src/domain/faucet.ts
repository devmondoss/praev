import { amountToStroops, stroopsToAmount } from "@/domain/payments/payment";

/**
 * Faucet de praev (ADR-050): envía XLM de testnet, sin valor, para que quien prueba la
 * plataforma pueda firmar sin depender de Friendbot. Es una cantidad fija y simbólica;
 * no depende de ninguna pregunta ni de ningún resultado.
 */
export const FAUCET_GRANT_STROOPS = 200_000_000n; // 20 XLM
export const FAUCET_GRANT = stroopsToAmount(FAUCET_GRANT_STROOPS);

/** Reserva mínima que la cuenta del faucet conserva para no quedar inutilizable. */
export const FAUCET_RESERVE_STROOPS = 20_000_000n; // 2 XLM

export type FaucetPlan = "create" | "payment" | "enough";

/**
 * Qué hacer según el saldo nativo del destino: no existe → crearla; tiene menos que la dotación →
 * enviarle la dotación; ya tiene esa cantidad o más → nada. Un saldo ilegible cuenta como «suficiente»:
 * ante la duda, el faucet no paga.
 */
export function faucetPlan(native: string | null | undefined): FaucetPlan {
  if (native === null || native === undefined) return "create";
  try {
    return amountToStroops(native) < FAUCET_GRANT_STROOPS ? "payment" : "enough";
  } catch {
    return "enough";
  }
}

/** ¿La cuenta del faucet puede enviar otra dotación y conservar su reserva? */
export function faucetCanPay(native: string): boolean {
  try {
    return amountToStroops(native) >= FAUCET_GRANT_STROOPS + FAUCET_RESERVE_STROOPS;
  } catch {
    return true;
  }
}

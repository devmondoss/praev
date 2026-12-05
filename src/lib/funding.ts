/**
 * Fondos de la cuenta de testnet: ¿existe y tiene XLM para pagar la comisión?
 * Se consulta desde el navegador a Horizon testnet (público, solo lectura) y se
 * piden fondos de prueba a Friendbot. praev no guarda nada de esto: es el estado
 * de la red, leído cada vez. Cualquier fallo de red es «desconocido», nunca «sin fondos».
 */
import { HORIZON_TESTNET_URL } from "@/lib/stellar/network";

export const HORIZON_TESTNET = HORIZON_TESTNET_URL;
export const FRIENDBOT_URL = "https://friendbot.stellar.org";

export type Funding =
  | { state: "unknown" }
  | { state: "unfunded" }
  | { state: "funded"; xlm: string };

type Fetch = typeof fetch;

/** Saldo nativo de una respuesta de Horizon; `null` si no trae uno legible. */
function nativeBalance(body: unknown): string | null {
  const balances = (body as { balances?: { asset_type?: unknown; balance?: unknown }[] } | null)?.balances;
  const native = Array.isArray(balances) ? balances.find((b) => b?.asset_type === "native") : undefined;
  return typeof native?.balance === "string" && /^\d+(\.\d+)?$/.test(native.balance) ? native.balance : null;
}

/** 200 con saldo → con fondos; 404 → la cuenta aún no existe; cualquier otra cosa → desconocido. */
export async function checkFunding(address: string, fetchImpl: Fetch = fetch): Promise<Funding> {
  try {
    const response = await fetchImpl(`${HORIZON_TESTNET}/accounts/${encodeURIComponent(address)}`, { cache: "no-store" });
    if (response.status === 404) return { state: "unfunded" };
    if (!response.ok) return { state: "unknown" };
    const xlm = nativeBalance(await response.json());
    return xlm === null ? { state: "unknown" } : { state: "funded", xlm };
  } catch {
    return { state: "unknown" };
  }
}

/**
 * Pide XLM de prueba a Friendbot y vuelve a leer el saldo. Friendbot responde 400 si la cuenta ya
 * estaba fondeada: no es un error para quien solo quiere seguir.
 */
export async function requestTestFunds(address: string, fetchImpl: Fetch = fetch): Promise<Funding> {
  try {
    await fetchImpl(`${FRIENDBOT_URL}/?addr=${encodeURIComponent(address)}`, { cache: "no-store" });
  } catch {
    // Se comprueba el saldo igual: el fallo real se ve ahí.
  }
  return checkFunding(address, fetchImpl);
}

/** «9 999,9999» → «9 999,99»: dos decimales y separador de miles, para mostrar. */
export function formatXlm(xlm: string): string {
  const value = Number(xlm);
  return Number.isFinite(value) ? value.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : xlm;
}

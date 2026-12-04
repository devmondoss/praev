import "server-only";

import { ApiError } from "@/server/api/http";
import { CIRCLE_TESTNET_USDC_ISSUER } from "@/lib/stellar/assets";
import { HORIZON_TESTNET_URL, isOfficialTestnetHorizon } from "@/lib/stellar/network";

import { parsePaymentEnvelope, PaymentTxError, transactionHash, type ObservedPayment } from "./payment-tx";

export type AccountView = {
  sequence: string;
  native: string;
  /** `null` si la cuenta no tiene línea de confianza al USDC de Circle en testnet. */
  usdc: string | null;
};

export type ChainResult =
  | { state: "pending" }
  | { state: "failed"; code: string }
  | { state: "success"; ledger: number; txHash: string; observed: ObservedPayment };

export interface PaymentChain {
  inspect(address: string): Promise<AccountView | null>;
  submit(signedXdr: string): Promise<ChainResult>;
  read(txHash: string): Promise<ChainResult>;
}

type FetchImpl = typeof fetch;

const AMOUNT = /^(?:0|[1-9]\d*)(?:\.\d+)?$/;

/**
 * Cliente de Horizon testnet para pagos clásicos. La URL se fija al origen
 * oficial: no sigue redirecciones y no acepta mainnet.
 */
export function horizonPaymentChain(horizonUrl: string = HORIZON_TESTNET_URL, fetchImpl: FetchImpl = fetch): PaymentChain {
  if (!isOfficialTestnetHorizon(horizonUrl)) {
    throw new ApiError("WRONG_NETWORK", "praev solo usa Horizon de testnet.");
  }
  const origin = HORIZON_TESTNET_URL;

  return {
    inspect: (address) => inspectAccount(origin, address, fetchImpl),
    submit: (xdr) => submitPayment(origin, xdr, fetchImpl),
    read: (hash) => readPayment(origin, hash, fetchImpl),
  };
}

/** Envía cualquier sobre firmado (pago o changeTrust) y dice si entró en un ledger. */
export async function submitSignedTransaction(
  horizonUrl: string,
  xdr: string,
  fetchImpl: FetchImpl = fetch,
): Promise<{ state: "success"; ledger: number; hash: string; envelopeXdr: string } | { state: "failed"; code: string } | { state: "pending" }> {
  if (!isOfficialTestnetHorizon(horizonUrl)) {
    throw new ApiError("WRONG_NETWORK", "praev solo usa Horizon de testnet.");
  }
  let response: Response;
  try {
    response = await fetchImpl(`${HORIZON_TESTNET_URL}/transactions`, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(45_000),
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ tx: xdr }),
    });
  } catch {
    throw new ApiError("HORIZON_UNAVAILABLE", "Horizon testnet no respondió. Reintenta en unos segundos.");
  }
  const body = await readBody(response);
  if (response.ok) return successEnvelope(body);
  const code = failureCode(body);
  if (code === "tx_bad_seq") {
    let hash: string;
    try {
      hash = transactionHash(xdr);
    } catch {
      return { state: "failed", code: "rejected" };
    }
    const existing = await readRaw(HORIZON_TESTNET_URL, hash, fetchImpl);
    if (existing.state === "success") return existing;
    if (existing.state === "failed") return existing;
    return { state: "failed", code: "tx_bad_seq" };
  }
  if (response.status >= 500 || response.status === 408) return { state: "pending" };
  return { state: "failed", code };
}

async function submitPayment(origin: string, xdr: string, fetchImpl: FetchImpl): Promise<ChainResult> {
  const sent = await submitSignedTransaction(origin, xdr, fetchImpl);
  if (sent.state !== "success") return sent;
  return observedResult(sent);
}

async function readPayment(origin: string, txHash: string, fetchImpl: FetchImpl): Promise<ChainResult> {
  if (!/^[0-9a-f]{64}$/.test(txHash)) throw new ApiError("INVALID_INPUT", "El hash debe ser de 64 hex en minúsculas.");
  const raw = await readRaw(origin, txHash, fetchImpl);
  if (raw.state !== "success") return raw;
  return observedResult(raw);
}

function observedResult(sent: { ledger: number; hash: string; envelopeXdr: string }): ChainResult {
  let observed: ObservedPayment;
  try {
    observed = parsePaymentEnvelope(sent.envelopeXdr, { requireSignature: true });
  } catch (error) {
    if (error instanceof PaymentTxError) {
      throw new ApiError("INTEGRITY_ERROR", "La transacción entró en un ledger pero no es el pago preparado. No se registró.");
    }
    throw error;
  }
  if (observed.hash !== sent.hash) {
    throw new ApiError("INTEGRITY_ERROR", "El hash que devuelve Horizon no es el del sobre. No se registró.");
  }
  return { state: "success", ledger: sent.ledger, txHash: sent.hash, observed };
}

async function readRaw(
  origin: string,
  txHash: string,
  fetchImpl: FetchImpl,
): Promise<{ state: "success"; ledger: number; hash: string; envelopeXdr: string } | { state: "failed"; code: string } | { state: "pending" }> {
  let response: Response;
  try {
    response = await fetchImpl(`${origin}/transactions/${txHash}`, {
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("HORIZON_UNAVAILABLE", "Horizon testnet no respondió. Reintenta en unos segundos.");
  }
  if (response.status === 404) return { state: "pending" };
  const body = await readBody(response);
  if (response.status >= 500) throw new ApiError("HORIZON_UNAVAILABLE", "Horizon testnet no respondió. Reintenta en unos segundos.");
  if (!response.ok) return { state: "failed", code: "rejected" };
  return successEnvelope(body);
}

async function inspectAccount(origin: string, address: string, fetchImpl: FetchImpl): Promise<AccountView | null> {
  let response: Response;
  try {
    response = await fetchImpl(`${origin}/accounts/${encodeURIComponent(address)}`, {
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("HORIZON_UNAVAILABLE", "Horizon testnet no respondió. Reintenta en unos segundos.");
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new ApiError("HORIZON_UNAVAILABLE", "Horizon testnet no respondió. Reintenta en unos segundos.");
  const body = await readBody(response);
  const view = accountView(body);
  if (!view) throw new ApiError("HORIZON_UNAVAILABLE", "Horizon devolvió una cuenta que no se puede leer.");
  return view;
}

export function accountView(body: unknown): AccountView | null {
  const record = asRecord(body);
  const sequence = record?.sequence;
  const balances = record?.balances;
  if (typeof sequence !== "string" || !/^\d+$/.test(sequence) || !Array.isArray(balances)) return null;
  let native: string | null = null;
  let usdc: string | null = null;
  for (const item of balances) {
    const balance = asRecord(item);
    if (!balance || typeof balance.balance !== "string" || !AMOUNT.test(balance.balance)) continue;
    if (balance.asset_type === "native") native = balance.balance;
    if (
      balance.asset_type === "credit_alphanum4" &&
      balance.asset_code === "USDC" &&
      balance.asset_issuer === CIRCLE_TESTNET_USDC_ISSUER
    ) {
      usdc = balance.balance;
    }
  }
  if (!native) return null;
  return { sequence, native, usdc };
}

function successEnvelope(body: unknown): { state: "success"; ledger: number; hash: string; envelopeXdr: string } | { state: "failed"; code: string } {
  const record = asRecord(body);
  if (!record || record.successful !== true) return { state: "failed", code: failureCode(body) };
  const hash = typeof record.hash === "string" ? record.hash.toLowerCase() : "";
  const ledger = typeof record.ledger === "number" ? record.ledger : Number(record.ledger);
  const envelopeXdr = record.envelope_xdr;
  if (!/^[0-9a-f]{64}$/.test(hash) || !Number.isSafeInteger(ledger) || ledger <= 0 || typeof envelopeXdr !== "string") {
    throw new ApiError("INTEGRITY_ERROR", "Horizon confirmó la transacción sin el sobre o el ledger. No se registró.");
  }
  return { state: "success", ledger, hash, envelopeXdr };
}

export function failureCode(body: unknown): string {
  const extras = asRecord(asRecord(body)?.extras);
  const codes = asRecord(extras?.result_codes);
  const ops = Array.isArray(codes?.operations) ? codes.operations : [];
  const op = ops.find((item) => typeof item === "string" && item !== "op_success");
  const transaction = typeof codes?.transaction === "string" ? codes.transaction : "";
  const code = typeof op === "string" ? op : transaction;
  return /^[a-z0-9_]{1,40}$/.test(code) ? code : "rejected";
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

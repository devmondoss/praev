import "server-only";

import { randomUUID } from "node:crypto";

/** Códigos de error del contrato de transporte (07-engineering/03-errors). */
export type ApiErrorCode =
  | "INVALID_INPUT"
  | "INVALID_XDR"
  | "WRONG_NETWORK"
  | "QUESTION_NOT_FOUND"
  | "PROOF_NOT_FOUND"
  | "INTENT_NOT_FOUND"
  | "QUESTION_CLOSED"
  | "QUESTION_NOT_CLOSED"
  | "SEQ_CONFLICT"
  | "TERMINAL"
  | "ROLE_CONFLICT"
  | "INTENT_MISMATCH"
  | "COMMITMENT_MISMATCH"
  | "INTENT_EXPIRED"
  | "PAYLOAD_TOO_LARGE"
  | "INVALID_SIGNATURE"
  | "RATE_LIMITED"
  | "TRUSTLINE_REQUIRED"
  | "ALREADY_PAID"
  | "PAYMENT_NOT_FOUND"
  | "PAYMENTS_UNAVAILABLE"
  | "FAUCET_UNAVAILABLE"
  | "RPC_UNAVAILABLE"
  | "HORIZON_UNAVAILABLE"
  | "DB_UNAVAILABLE"
  | "INTEGRITY_ERROR"
  | "INTERNAL_ERROR";

const STATUS: Record<ApiErrorCode, { status: number; retryable: boolean }> = {
  INVALID_INPUT: { status: 400, retryable: false },
  INVALID_XDR: { status: 400, retryable: false },
  WRONG_NETWORK: { status: 400, retryable: false },
  INTENT_NOT_FOUND: { status: 404, retryable: false },
  QUESTION_CLOSED: { status: 409, retryable: false },
  QUESTION_NOT_CLOSED: { status: 409, retryable: false },
  SEQ_CONFLICT: { status: 409, retryable: false },
  TERMINAL: { status: 409, retryable: false },
  ROLE_CONFLICT: { status: 409, retryable: false },
  INTENT_MISMATCH: { status: 409, retryable: false },
  COMMITMENT_MISMATCH: { status: 409, retryable: false },
  INTENT_EXPIRED: { status: 410, retryable: false },
  PAYLOAD_TOO_LARGE: { status: 413, retryable: false },
  INVALID_SIGNATURE: { status: 400, retryable: false },
  RATE_LIMITED: { status: 429, retryable: true },
  TRUSTLINE_REQUIRED: { status: 400, retryable: false },
  ALREADY_PAID: { status: 409, retryable: false },
  PAYMENT_NOT_FOUND: { status: 404, retryable: false },
  PAYMENTS_UNAVAILABLE: { status: 503, retryable: false },
  FAUCET_UNAVAILABLE: { status: 503, retryable: false },
  RPC_UNAVAILABLE: { status: 503, retryable: true },
  HORIZON_UNAVAILABLE: { status: 503, retryable: true },
  QUESTION_NOT_FOUND: { status: 404, retryable: false },
  PROOF_NOT_FOUND: { status: 404, retryable: false },
  DB_UNAVAILABLE: { status: 503, retryable: true },
  INTEGRITY_ERROR: { status: 500, retryable: false },
  INTERNAL_ERROR: { status: 500, retryable: false },
};

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type ErrorEnvelope = { error: { code: ApiErrorCode; message: string; requestId: string; retryable: boolean } };

export function errorResponse(error: unknown, requestId: string = randomUUID()): Response {
  let code: ApiErrorCode = "INTERNAL_ERROR";
  let message = "Error interno. Inténtalo de nuevo.";
  if (error instanceof ApiError) {
    code = error.code;
    message = error.message;
  } else {
    // Nada de stack, SQL ni claves en la respuesta: solo el requestId para correlacionar el log.
    console.error(`[${requestId}]`, error instanceof Error ? error.message : error);
    if (error instanceof Error && /ECONN|ETIMEDOUT|ENOTFOUND|CONNECT_TIMEOUT|connection (terminated|closed|refused)|too many connections/i.test(error.message)) {
      code = "DB_UNAVAILABLE";
      message = "La base de datos no está disponible. Reintenta en unos segundos.";
    }
  }
  const { status, retryable } = STATUS[code];
  const body: ErrorEnvelope = { error: { code, message, requestId, retryable } };
  return Response.json(body, { status, headers: { "cache-control": "no-store", "x-request-id": requestId } });
}

/** Cursor opaco y estable: base64url de un JSON pequeño. */
export function encodeCursor(value: unknown): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

export function decodeCursor<T>(cursor: string, check: (v: unknown) => v is T): T {
  try {
    const value: unknown = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    if (check(value)) return value;
  } catch {
    // cae al error común
  }
  throw new ApiError("INVALID_INPUT", "cursor inválido");
}

/** `limit` entre 1 y 50 (por defecto 20). */
export function parseLimit(raw: string | null, fallback = 20): number {
  if (raw === null) return fallback;
  if (!/^\d{1,3}$/.test(raw)) throw new ApiError("INVALID_INPUT", "limit debe ser un entero entre 1 y 50");
  const n = Number(raw);
  if (n < 1 || n > 50) throw new ApiError("INVALID_INPUT", "limit debe ser un entero entre 1 y 50");
  return n;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function parseUuid(raw: string): string {
  const lower = raw.toLowerCase();
  if (!UUID.test(lower)) throw new ApiError("INVALID_INPUT", "id inválido: se espera un UUID");
  return lower;
}

/** Valor de una lista cerrada o error; `null` si no viene. */
export function parseEnum<T extends string>(raw: string | null, allowed: readonly T[], name: string): T | null {
  if (raw === null || raw === "") return null;
  if (!(allowed as readonly string[]).includes(raw)) {
    throw new ApiError("INVALID_INPUT", `${name} debe ser uno de: ${allowed.join(", ")}`);
  }
  return raw as T;
}

export const CACHE_PUBLIC = "public, max-age=0, s-maxage=10, stale-while-revalidate=20";

export function jsonResponse(body: unknown, cache: string = "no-store", requestId?: string): Response {
  return Response.json(body, { headers: { "cache-control": cache, ...(requestId ? { "x-request-id": requestId } : {}) } });
}

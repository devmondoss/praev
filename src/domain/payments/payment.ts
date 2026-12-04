/**
 * Pagos no custodiales de praev (ADR-043). Puro: no habla con la red ni con
 * la base. El precio lo fija este módulo; el cliente no elige el monto.
 * Nada de lo que sale de aquí depende del resultado de una pregunta.
 */
import { z } from "zod";

import { canonicalString, sha256Hex, UUID_LOWER } from "@/lib/hash";
import { stellarAccount, uuidLower } from "@/lib/schemas/common";
import { CIRCLE_TESTNET_USDC_ISSUER, usdcIssuerFor, type AssetCode } from "@/lib/stellar/assets";

export const PAYMENT_SCHEMA = "praev.pay.v1";

export const PAYMENT_DISCLAIMER =
  "Testnet: este activo no tiene valor real. El monto es fijo, no depende del resultado y praev no custodia los fondos.";

/** Ventana para firmar en la wallet. Pasado ese plazo hay que preparar otra vez. */
export const SIGN_WINDOW_SECONDS = 600;

/** Como máximo tantas preparaciones por cuenta cada 10 minutos. */
export const MAX_PAYMENT_PREPARES_PER_10_MIN = 10;

/**
 * Reserva nativa que la cuenta debe conservar además del monto y la comisión,
 * para no dejarla por debajo del mínimo de Stellar (reserva base y subentradas).
 */
export const MIN_NATIVE_LEFT_STROOPS = 20_000_000n;

/** Comisión base de una operación (100 stroops). */
export const PAYMENT_FEE_STROOPS = 100n;

const STROOPS_PER_UNIT = 10_000_000n;

/**
 * Precios fijos de testnet, en stroops (7 decimales). Cambiarlos exige
 * migración: `payments` rechaza cualquier otro monto.
 *   patrocinio: 10 XLM o 1 USDC
 *   propina:     1 XLM o 1 USDC
 */
export const PAYMENT_PRICES = {
  sponsor: { XLM: 100_000_000n, USDC: 10_000_000n },
  tip: { XLM: 10_000_000n, USDC: 10_000_000n },
} as const;

export const PURPOSES = ["sponsor", "tip"] as const;
export type Purpose = (typeof PURPOSES)[number];
export const REFERENCE_TYPES = ["question", "proposal", "maker"] as const;
export type ReferenceType = (typeof REFERENCE_TYPES)[number];

const AMOUNT_RE = /^(?:0|[1-9]\d{0,11})(?:\.(\d{1,7}))?$/;

export class PaymentInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentInputError";
  }
}

/** `10` y `10.5` pasan a `10.0000000` / `10.5000000`. Rechaza basura y más de 7 decimales. */
export function amountToStroops(amount: string): bigint {
  if (!AMOUNT_RE.test(amount)) throw new PaymentInputError(`Monto inválido: ${amount}`);
  const [whole, frac = ""] = amount.split(".");
  return BigInt(whole!) * STROOPS_PER_UNIT + BigInt(frac.padEnd(7, "0"));
}

export function stroopsToAmount(stroops: bigint): string {
  if (stroops < 0n) throw new PaymentInputError("Monto negativo.");
  const whole = stroops / STROOPS_PER_UNIT;
  const frac = (stroops % STROOPS_PER_UNIT).toString().padStart(7, "0");
  return `${whole.toString()}.${frac}`;
}

export function canonicalAmount(amount: string): string {
  return stroopsToAmount(amountToStroops(amount));
}

export function priceStroops(purpose: Purpose, asset: AssetCode): bigint {
  return PAYMENT_PRICES[purpose][asset];
}

export function priceAmount(purpose: Purpose, asset: AssetCode): string {
  return stroopsToAmount(priceStroops(purpose, asset));
}

export type MemoParts = {
  purpose: Purpose;
  asset: AssetCode;
  amount: string;
  payer: string;
  destination: string;
  referenceType: ReferenceType;
  referenceId: string;
  questionId: string | null;
};

/**
 * Texto exacto cuyo SHA-256 es el memo hash de la transacción. Una línea por
 * campo, sin línea vacía al final, para recomputarlo sin el código de praev:
 *
 *   praev.pay.v1
 *   purpose:sponsor|tip
 *   asset:XLM|USDC
 *   issuer:-|<emisor Circle testnet>
 *   amount:<siete decimales>
 *   payer:<G…>
 *   destination:<G…>
 *   reference:<question|proposal|maker>:<id>
 *   question:<uuid o ->
 */
export function paymentMemoPreimage(parts: MemoParts): string {
  const question = parts.questionId ?? "-";
  const issuer = parts.asset === "USDC" ? CIRCLE_TESTNET_USDC_ISSUER : "-";
  return [
    PAYMENT_SCHEMA,
    `purpose:${parts.purpose}`,
    `asset:${parts.asset}`,
    `issuer:${issuer}`,
    `amount:${parts.amount}`,
    `payer:${parts.payer}`,
    `destination:${parts.destination}`,
    `reference:${parts.referenceType}:${parts.referenceId}`,
    `question:${question}`,
  ].join("\n");
}

export async function paymentMemoHash(preimage: string): Promise<string> {
  return sha256Hex(new TextEncoder().encode(preimage));
}

/** Hash de idempotencia: la misma petición, con el precio ya resuelto, reutiliza la preparación vigente. */
export async function paymentRequestHash(parts: MemoParts): Promise<string> {
  return sha256Hex(new TextEncoder().encode(canonicalString({ schema: PAYMENT_SCHEMA, ...parts })));
}

export type PaymentRequest = MemoParts;

const sponsorSchema = z.strictObject({
  purpose: z.literal("sponsor"),
  asset: z.enum(["XLM", "USDC"]),
  payer: stellarAccount,
  reference: z.strictObject({
    type: z.enum(["question", "proposal"]),
    id: uuidLower,
  }),
});

const tipSchema = z.strictObject({
  purpose: z.literal("tip"),
  asset: z.enum(["XLM", "USDC"]),
  payer: stellarAccount,
  maker: stellarAccount,
  questionId: uuidLower.optional(),
});

/**
 * El cliente dice qué quiere pagar y con qué activo. No manda monto ni
 * destino: el patrocinio siempre va a la tesorería y la propina al maker,
 * por el precio de `PAYMENT_PRICES`.
 */
export function parsePaymentRequest(input: unknown): PaymentRequest {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new PaymentInputError("El cuerpo del pago no es un objeto.");
  }
  const purpose = (input as { purpose?: unknown }).purpose;
  if (purpose !== "sponsor" && purpose !== "tip") {
    throw new PaymentInputError("purpose debe ser sponsor o tip.");
  }
  const parsed = (purpose === "sponsor" ? sponsorSchema : tipSchema).safeParse(input);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((issue) => `${issue.path.join(".") || "cuerpo"}: ${issue.message}`).join("; ");
    throw new PaymentInputError(detail);
  }
  if (parsed.data.purpose === "sponsor") {
    const { asset, payer, reference } = parsed.data;
    const amount = priceAmount("sponsor", asset);
    return {
      purpose: "sponsor",
      asset,
      amount,
      payer,
      destination: "",
      referenceType: reference.type,
      referenceId: reference.id.toLowerCase(),
      questionId: reference.type === "question" ? reference.id.toLowerCase() : null,
    };
  }
  const { asset, payer, maker, questionId } = parsed.data;
  return {
    purpose: "tip",
    asset,
    amount: priceAmount("tip", asset),
    payer,
    destination: maker,
    referenceType: "maker",
    referenceId: maker,
    questionId: questionId?.toLowerCase() ?? null,
  };
}

export function issuerOf(asset: AssetCode): string | null {
  return usdcIssuerFor(asset);
}

/** La petición todavía no trae destino cuando es un patrocinio: lo pone el servicio. */
export function withDestination(request: PaymentRequest, destination: string): PaymentRequest {
  return { ...request, destination };
}

export function isUuid(value: string): boolean {
  return UUID_LOWER.test(value);
}

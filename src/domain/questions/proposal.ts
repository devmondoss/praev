/**
 * Propuesta de pregunta del taker (`praev.proposal.v1`, HU-50, ADR-030): el taker explica la
 * decisión que quiere informar y el umbral de referencia (solo la razón C/L en bps, nunca los
 * montos). Va firmada con la wallet; no pide montos ni datos personales. El curador la revisa
 * y, si procede, la convierte en una pregunta. Puro: corre igual en navegador y servidor.
 */
import { z } from "zod";

import { canonicalString, sha256Hex } from "@/lib/hash";
import { bps, stellarAccount, text, unixSeconds } from "@/lib/schemas/common";

import { CATEGORY_IDS, enabledAggregations, isKnownSubcategory } from "./categories";
import { isCountryCode } from "./spec";

export const PROPOSAL_SCHEMA = "praev.proposal.v1";

/** Tolerancia de reloj entre la firma del navegador y el servidor (anti-repetición). */
export const PROPOSAL_MAX_SKEW_SECONDS = 600;

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const LONG_NUMBER = /\d(?:[\s.\-()]?\d){7,}/; // teléfonos, documentos, cuentas
// Símbolo de moneda antes de un número, o un monto de 4+ cifras con su moneda («5000 soles»). Un tipo de
// cambio como «3,500 soles por dólar» (una cifra antes de la coma) es un umbral legítimo, no un monto.
const MONEY = /(?:\$|S\/\.?|US\$|€)\s?\d|\b\d{4,}\s?(?:usd|pen|soles?|d[oó]lares|eur|euros)\b/i;

/** Rechaza correos, números largos y montos: la propuesta es pública y no lleva datos privados ni dinero. */
export function sensitiveReason(value: string): string | null {
  if (EMAIL.test(value)) return "no incluyas correos electrónicos";
  if (LONG_NUMBER.test(value)) return "no incluyas teléfonos, documentos ni números de cuenta";
  if (MONEY.test(value)) return "no incluyas montos: el umbral de referencia se declara como porcentaje";
  return null;
}

const safe = (max: number, required = true) =>
  text(max, { required, multiline: true }).superRefine((s, ctx) => {
    const reason = sensitiveReason(s);
    if (reason) ctx.addIssue({ code: "custom", message: reason });
  });

export const proposalSchema = z
  .strictObject({
    schema: z.literal(PROPOSAL_SCHEMA),
    requester: stellarAccount,
    category: z.enum(CATEGORY_IDS as [string, ...string[]]),
    subcategory: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/),
    country: z.string().refine(isCountryCode, { message: "país ISO 3166-1 alfa-2 o XX" }),
    region: safe(120, false).nullable(),
    /** La pregunta como la formularía el taker (el curador la redacta con la plantilla). */
    question: safe(200),
    decisionContext: safe(500),
    beneficiaries: z.array(safe(120)).min(1).max(3),
    sourceSuggestion: safe(300),
    referenceThresholdBps: bps.nullable(),
    /** Fecha límite deseada para decidir (Unix s), opcional. */
    decideBy: unixSeconds.nullable(),
    createdAt: unixSeconds,
  })
  .superRefine((p, ctx) => {
    if (!isKnownSubcategory(p.category, p.subcategory)) {
      ctx.addIssue({ code: "custom", path: ["subcategory"], message: "subcategoría desconocida para esta categoría" });
    } else if (enabledAggregations(p.category, p.subcategory) === null) {
      ctx.addIssue({ code: "custom", path: ["subcategory"], message: "esa subcategoría aún no tiene una fuente con GO" });
    }
  });

export type Proposal = z.infer<typeof proposalSchema>;

export class ProposalError extends Error {
  constructor(readonly issues: string[]) {
    super(`propuesta inválida: ${issues.join("; ")}`);
    this.name = "ProposalError";
  }
}

export function parseProposal(input: unknown): Proposal {
  const r = proposalSchema.safeParse(input);
  if (!r.success) throw new ProposalError(r.error.issues.map((i) => `${i.path.join(".") || "propuesta"}: ${i.message}`));
  return r.data;
}

/** Texto canónico (el mensaje que firma la wallet), sus bytes y su hash. */
export async function sealProposal(input: unknown): Promise<{ proposal: Proposal; message: string; bytes: Uint8Array; hash: string }> {
  const proposal = parseProposal(input);
  const message = canonicalString(proposal);
  const bytes = new TextEncoder().encode(message);
  return { proposal, message, bytes, hash: await sha256Hex(bytes) };
}

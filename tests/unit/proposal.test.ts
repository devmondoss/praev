// HU-50: propuesta del taker: validación sin montos ni PII, firma SEP-53 y cola con límite.
import { Keypair } from "@stellar/stellar-sdk";
import { beforeEach, describe, expect, it } from "vitest";

import { parseProposal, ProposalError, sealProposal, sensitiveReason } from "@/domain/questions/proposal";
import { sha256 } from "@/lib/hash";
import { listProposals, reviewProposal } from "@/server/db/proposals";
import type { Db } from "@/server/db/sql";
import { MAX_OPEN_PROPOSALS, submitProposal } from "@/server/proposals/submit";
import { verifyMessageSignature } from "@/server/proposals/verify";

import { migratedDb } from "../helpers/pglite";

const NOW = 1_795_000_000;
const taker = Keypair.random();

const base = (over: Record<string, unknown> = {}) => ({
  schema: "praev.proposal.v1",
  requester: taker.publicKey(),
  category: "economy_finance",
  subcategory: "fx_daily",
  country: "PE",
  region: null,
  question: "¿El dólar interbancario del BCRP superará 3,500 el 10 dic?",
  decisionContext: "Decidir si compro dólares antes del pago a mi proveedor o espero.",
  beneficiaries: ["Importadores con pagos en dólares"],
  sourceSuggestion: "BCRP, serie PD04638PD",
  referenceThresholdBps: 5500,
  decideBy: NOW + 86_400,
  createdAt: NOW,
  ...over,
});

/** Firma de mensaje SEP-53 como la haría una wallet. */
async function sign(kp: Keypair, message: string): Promise<string> {
  const digest = await sha256(new TextEncoder().encode(`Stellar Signed Message:\n${message}`));
  return Buffer.from(kp.sign(Buffer.from(digest))).toString("base64");
}

describe("sensitiveReason", () => {
  it("rechaza correos, números largos y montos; acepta texto normal", () => {
    expect(sensitiveReason("escríbeme a ana@correo.com")).toMatch(/correos/);
    expect(sensitiveReason("mi DNI es 12345678")).toMatch(/teléfonos/);
    expect(sensitiveReason("llámame al +51 987 654 321")).toMatch(/teléfonos/);
    expect(sensitiveReason("pierdo US$ 20000 si sube")).toMatch(/montos/);
    expect(sensitiveReason("son 5000 soles")).toMatch(/montos/);
    expect(sensitiveReason("perdería $500")).toMatch(/montos/);
    expect(sensitiveReason("umbral de 3,500 soles por dólar el 10 dic")).toBeNull();
    expect(sensitiveReason("Decidir si compro dólares antes del pago")).toBeNull();
  });
});

describe("proposalSchema", () => {
  it("acepta una propuesta válida y rechaza subcategorías sin fuente, países inválidos y campos extra", () => {
    expect(parseProposal(base()).category).toBe("economy_finance");
    expect(parseProposal(base({ subcategory: "policy_rate" })).subcategory).toBe("policy_rate");
    expect(() => parseProposal(base({ category: "climate_environment", subcategory: "temperature" }))).toThrow(/GO/);
    expect(() => parseProposal(base({ category: "health", subcategory: "alerts" }))).toThrow(ProposalError);
    expect(() => parseProposal(base({ country: "ZZ" }))).toThrow(/país/);
    expect(() => parseProposal({ ...base(), monto: 100 })).toThrow();
    expect(() => parseProposal(base({ decisionContext: "pierdo $20000" }))).toThrow(/montos/);
    expect(() => parseProposal(base({ beneficiaries: [] }))).toThrow();
    expect(() => parseProposal(base({ referenceThresholdBps: 10_001 }))).toThrow();
  });

  it("el mensaje firmado es canónico y estable", async () => {
    const a = await sealProposal(base());
    const b = await sealProposal(JSON.parse(JSON.stringify(base())));
    expect(a.message).toBe(b.message);
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.message.startsWith("{")).toBe(true);
  });
});

describe("verifyMessageSignature (SEP-53)", () => {
  it("acepta la firma de la cuenta (base64 o hex) y rechaza otra cuenta, otro texto o basura", async () => {
    const message = "hola praev";
    const sig = await sign(taker, message);
    expect(await verifyMessageSignature(taker.publicKey(), message, sig)).toBe(true);
    expect(await verifyMessageSignature(taker.publicKey(), message, Buffer.from(sig, "base64").toString("hex"))).toBe(true);
    expect(await verifyMessageSignature(Keypair.random().publicKey(), message, sig)).toBe(false);
    expect(await verifyMessageSignature(taker.publicKey(), `${message}!`, sig)).toBe(false);
    for (const bad of ["", "abc", "A".repeat(86) + "==", "zz".repeat(64)]) expect(await verifyMessageSignature(taker.publicKey(), message, bad)).toBe(false);
    expect(await verifyMessageSignature("no-es-una-cuenta", message, sig)).toBe(false);
  });
});

describe("submitProposal", () => {
  let db: Db;
  beforeEach(async () => {
    db = await migratedDb();
  });
  const send = async (over: Record<string, unknown> = {}, signer = taker, now = NOW) => {
    const { message } = await sealProposal(base(over));
    return submitProposal(db, { proposal: base(over), signature: await sign(signer, message) }, now);
  };

  it("guarda la propuesta firmada como `submitted` y es idempotente", async () => {
    const first = await send();
    expect(first).toMatchObject({ status: "submitted", created: true });
    const again = await send();
    expect(again).toMatchObject({ id: first.id, created: false });
    expect(await listProposals(db)).toHaveLength(1);
  });

  it("rechaza firma ajena, hora desfasada y propuestas con montos, sin guardar nada", async () => {
    await expect(send({}, Keypair.random())).rejects.toMatchObject({ code: "INVALID_SIGNATURE" });
    await expect(send({}, taker, NOW + 601)).rejects.toMatchObject({ code: "INVALID_INPUT" });
    // La validación va antes que la firma: ni siquiera se llega a comprobarla.
    await expect(
      submitProposal(db, { proposal: base({ question: "¿El dólar subirá si pierdo US$ 20000?" }), signature: "A".repeat(86) + "==" }, NOW),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(await listProposals(db)).toEqual([]);
  });

  it("limita las pendientes por taker y la cuarta no queda guardada", async () => {
    for (let i = 0; i < MAX_OPEN_PROPOSALS; i++) await send({ question: `¿Pregunta número ${i} del dólar?` });
    await expect(send({ question: "¿Una más del dólar?" })).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(await listProposals(db)).toHaveLength(MAX_OPEN_PROPOSALS);
  });
});

describe("revisión del curador", () => {
  it("solo se revisa una vez y deja la nota", async () => {
    const db = await migratedDb();
    const sent = await (async () => {
      const { message } = await sealProposal(base());
      return submitProposal(db, { proposal: base(), signature: await sign(taker, message) }, NOW);
    })();
    const reviewed = await reviewProposal(db, sent.id, "accepted", "Se publica con la plantilla fx_daily");
    expect(reviewed).toMatchObject({ status: "accepted", reviewNote: "Se publica con la plantilla fx_daily" });
    await expect(reviewProposal(db, sent.id, "rejected", "otra vez")).rejects.toThrow(/ya fue revisada/);
    expect(await listProposals(db, "submitted")).toEqual([]);
  });
});

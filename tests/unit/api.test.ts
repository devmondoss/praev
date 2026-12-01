// HU-20: capa de datos de la API pública con Postgres real (PGlite):
// filtros con allowlist, cursor opaco, errores estándar y, sobre todo, que
// ninguna respuesta filtra una probabilidad antes del cierre.
import { beforeEach, describe, expect, it } from "vitest";

import { sealThesis } from "@/domain/forecasts/thesis";
import { consensusOf, medianBps } from "@/lib/consensus";
import { hashQuestionSpec } from "@/domain/questions/spec";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ApiError, decodeCursor, encodeCursor, errorResponse, parseLimit, parseUuid } from "@/server/api/http";
import { getQuestionApi, listForecastsApi, listQuestionsApi, proofApi } from "@/server/api/questions";
import { setBaseline } from "@/server/db/baselines";
import { ensureDeployment } from "@/server/db/deployments";
import { insertQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import { advanceSyncState } from "@/server/db/sync";
import { insertThesisPayload } from "@/server/db/theses";

import { migratedDb } from "../helpers/pglite";
import { fx, rain } from "../helpers/specs";

const MAKER_A = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const MAKER_B = "GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK";
const q = (params: Record<string, string> = {}) => new URLSearchParams(params);

let db: Db;
let deploymentId: string;

beforeEach(async () => {
  db = await migratedDb();
  deploymentId = await ensureDeployment(db, DEPLOYMENT);
});

async function open(spec: ReturnType<typeof fx>, status: "OPEN" | "DRAFT" = "OPEN") {
  const { bytes, specHash } = await hashQuestionSpec(spec);
  await insertQuestion(db, { deploymentId, specBytes: bytes, specHash, status, createdTx: status === "OPEN" ? "ab".repeat(32) : null });
}

/** Sella una tesis: payload guardado + compromiso en `forecasts`. */
async function seal(address: string, seq: number, probabilityBps: number, kind: "human" | "agent" = "human") {
  const sealed = await sealThesis({
    schema: "praev.thesis.v1",
    questionId: fx().id,
    forecaster: address,
    seq,
    kind,
    probabilityBps,
    anchorBps: 5000,
    factors: [],
    evidence: [],
    changeMyMind: "",
    note: "DEMO",
    informationCutoff: fx().closesAt - 100,
    agent: kind === "agent" ? { model: "m", provider: "p", promptVersion: "v1" } : null,
    salt: String(seq).repeat(64).slice(0, 64),
  });
  await insertThesisPayload(db, { questionId: fx().id, address, seq, commitment: sealed.commitment, bytes: sealed.bytes, source: "prepare" });
  await db.query(
    `insert into forecasts (question_id, address, seq, commitment, ledger_time, tx_hash, ledger)
     values ($1::uuid, $2, $3::integer, $4, 5, $5, 5)`,
    [fx().id, address, seq, sealed.commitment, `${seq}${address.charCodeAt(1)}`.padEnd(64, "e")],
  );
}

const indexedAt = (time: number) => advanceSyncState(db, deploymentId, { cursor: "c", lastLedger: 10, lastLedgerTime: time });

describe("consenso", () => {
  it("mediana: impar, par redondeada y vacía", () => {
    expect(medianBps([7000])).toBe(7000);
    expect(medianBps([7000, 6000])).toBe(6500);
    expect(medianBps([1, 2])).toBe(2);
    expect(medianBps([])).toBeNull();
  });

  it("usa la última versión de cada maker y separa humanos de la IA", () => {
    const r = consensusOf([
      { address: "A", seq: 1, kind: "human", probabilityBps: 7000 },
      { address: "A", seq: 2, kind: "human", probabilityBps: 8000 },
      { address: "B", seq: 1, kind: "agent", probabilityBps: 6000 },
    ]);
    expect(r.all).toEqual({ medianBps: 7000, n: 2 });
    expect(r.human).toEqual({ medianBps: 8000, n: 1 });
    expect(consensusOf([])).toEqual({ all: null, human: null });
  });
});

describe("http", () => {
  it("limit entre 1 y 50; id UUID; cursor opaco", () => {
    expect(parseLimit(null)).toBe(20);
    expect(parseLimit("50")).toBe(50);
    for (const bad of ["0", "51", "-1", "abc", "1e2", "5000"]) expect(() => parseLimit(bad)).toThrow(ApiError);
    expect(parseUuid("3A1F6C2E-7B4D-4E8A-9C10-2D3E4F5A6B7C")).toBe("3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c");
    expect(() => parseUuid("../../etc/passwd")).toThrow(ApiError);
    const c = encodeCursor({ a: 1 });
    expect(decodeCursor(c, (v): v is { a: number } => typeof (v as { a: number }).a === "number")).toEqual({ a: 1 });
    expect(() => decodeCursor("%%%", (value): value is object => typeof value === "object")).toThrow(/cursor inválido/);
  });

  it("el envelope de error lleva code, message, requestId y retryable, sin detalles internos", async () => {
    const res = errorResponse(new ApiError("QUESTION_NOT_FOUND", "La pregunta no existe."), "req-1");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: { code: "QUESTION_NOT_FOUND", message: "La pregunta no existe.", requestId: "req-1", retryable: false } });
    const internal = errorResponse(new Error('select * from secret where password = "x"'), "req-2");
    const body = (await internal.json()) as { error: { message: string; code: string; retryable: boolean } };
    expect(JSON.stringify(body)).not.toMatch(/select|secret|password/i);
    expect(body.error.code).toBe("INTERNAL_ERROR");
    const down = errorResponse(new Error("connect ECONNREFUSED 10.0.0.1:5432"), "req-3");
    expect(down.status).toBe(503);
    expect(((await down.json()) as typeof body).error.retryable).toBe(true);
  });
});

describe("GET /questions", () => {
  it("lista solo publicadas, filtra con allowlist y rechaza lo desconocido", async () => {
    await open(fx());
    await open(rain());
    await open({ ...fx(), id: "00000000-0000-4000-8000-0000000000aa" }, "DRAFT");
    const all = await listQuestionsApi(db, deploymentId, q());
    expect(all.items.map((i) => i.spec.mode).sort()).toEqual(["DEMO", "LIVE"]);
    expect(all.items.every((i) => i.proof.chainId.length === 64)).toBe(true);
    expect((await listQuestionsApi(db, deploymentId, q({ mode: "DEMO" }))).items).toHaveLength(1);
    expect((await listQuestionsApi(db, deploymentId, q({ category: "climate_environment" }))).items).toHaveLength(1);
    expect((await listQuestionsApi(db, deploymentId, q({ status: "RESOLVED" }))).items).toHaveLength(0);
    const invalid: Record<string, string>[] = [{ mode: "MAINNET" }, { status: "x" }, { category: "__proto__" }, { limit: "99" }, { cursor: "zzz" }];
    for (const bad of invalid) {
      await expect(listQuestionsApi(db, deploymentId, q(bad))).rejects.toThrow(ApiError);
    }
  });

  it("pagina con cursor opaco y estable", async () => {
    await open(fx());
    await open({ ...fx(), id: "00000000-0000-4000-8000-0000000000bb", closesAt: fx().closesAt + 100, observationStart: fx().observationStart + 100 });
    await open(rain());
    const first = await listQuestionsApi(db, deploymentId, q({ limit: "2" }));
    expect(first.items).toHaveLength(2);
    expect(first.nextCursor).toEqual(expect.any(String));
    const second = await listQuestionsApi(db, deploymentId, q({ limit: "2", cursor: first.nextCursor! }));
    expect(second.items).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
    const ids = [...first.items, ...second.items].map((i) => i.id);
    expect(new Set(ids).size).toBe(3);
  });

  it("sin indexador el conteo es null, nunca un 0 inventado", async () => {
    await open(fx());
    expect((await listQuestionsApi(db, deploymentId, q())).items[0]!.sealedCount).toBeNull();
    await indexedAt(1);
    expect((await listQuestionsApi(db, deploymentId, q())).items[0]!.sealedCount).toBe(0);
  });
});

describe("GET /questions/{id} y /forecasts: nada se revela antes del cierre", () => {
  beforeEach(async () => {
    await open(fx());
    await seal(MAKER_A, 1, 7000);
    await seal(MAKER_B, 1, 6000, "agent");
  });

  it("antes del cierre: solo compromisos, sin probabilidad ni consenso, en ninguna respuesta", async () => {
    await indexedAt(fx().closesAt - 1);
    const detail = await getQuestionApi(db, deploymentId, fx().id);
    expect(detail).toMatchObject({ sealedCount: 2, revealed: false, consensus: null, humanConsensus: null });
    const list = await listForecastsApi(db, deploymentId, fx().id, q());
    expect(list.revealed).toBe(false);
    expect(list.items).toHaveLength(2);
    const text = JSON.stringify([detail, list, await proofApi(db, deploymentId, fx().id)]);
    expect(text).not.toMatch(/probabilityBps|"thesis"|changeMyMind|salt/);
    expect(list.items[0]).toEqual(expect.objectContaining({ address: MAKER_A, seq: 1, commitment: expect.any(String), txHash: expect.any(String) }));
    expect(Object.keys(list.items[0]!).sort()).toEqual(["address", "commitment", "explorer", "ledgerTime", "seq", "txHash"]);
  });

  it("sin reloj de ledger indexado tampoco se revela nada", async () => {
    const list = await listForecastsApi(db, deploymentId, fx().id, q());
    expect(list.revealed).toBe(false);
    expect(JSON.stringify(list)).not.toMatch(/probabilityBps/);
  });

  it("al cierre exacto se revelan las tesis y aparece el consenso: mediana 6500, humanos 7000", async () => {
    await indexedAt(fx().closesAt);
    const detail = await getQuestionApi(db, deploymentId, fx().id);
    expect(detail).toMatchObject({ revealed: true, consensus: { medianBps: 6500, n: 2 }, humanConsensus: { medianBps: 7000, n: 1 } });
    const list = await listForecastsApi(db, deploymentId, fx().id, q());
    expect(list.items.map((i) => ("status" in i ? i.status : null))).toEqual(["revealed", "revealed"]);
    expect(JSON.stringify(list)).toMatch(/probabilityBps/);
  });

  it("un compromiso sin su tesis guardada queda `unrevealed`, no se oculta", async () => {
    await indexedAt(fx().closesAt);
    await db.query(
      `insert into forecasts (question_id, address, seq, commitment, ledger_time, tx_hash, ledger) values ($1::uuid, $2, 2, $3, 5, $4, 5)`,
      [fx().id, MAKER_A, "ff".repeat(32), "99".repeat(32)],
    );
    const list = await listForecastsApi(db, deploymentId, fx().id, q());
    const statuses = list.items.map((i) => ("status" in i ? `${i.address.slice(0, 3)}:${i.seq}:${i.status}` : "?"));
    expect(statuses).toContain("GAA:1:revealed");
    expect(statuses).toContain("GAA:2:unrevealed");
    const unrevealed = list.items.find((i) => i.seq === 2)!;
    expect("thesis" in unrevealed).toBe(false);
  });

  it("filtra por address (para saber la siguiente versión) y rechaza una dirección inválida", async () => {
    await indexedAt(fx().closesAt - 1);
    const mine = await listForecastsApi(db, deploymentId, fx().id, q({ address: MAKER_B }));
    expect(mine.items.map((i) => i.address)).toEqual([MAKER_B]);
    expect((await listForecastsApi(db, deploymentId, fx().id, q({ address: "GBM6H4HBGNXGNKM4BX32CC3TCH6ALKDTAFRTNMBNSHB34ZSQL4QGBUPU" }))).items).toEqual([]);
    await expect(listForecastsApi(db, deploymentId, fx().id, q({ address: "no-es-g" }))).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("pagina los compromisos con cursor", async () => {
    await indexedAt(fx().closesAt - 1);
    const first = await listForecastsApi(db, deploymentId, fx().id, q({ limit: "1" }));
    expect(first.items).toHaveLength(1);
    const second = await listForecastsApi(db, deploymentId, fx().id, q({ limit: "1", cursor: first.nextCursor! }));
    expect(second.items).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
    expect(second.items[0]!.address).not.toBe(first.items[0]!.address);
  });

  it("un borrador o un id inexistente es 404 y un id mal formado es 400", async () => {
    await open({ ...fx(), id: "00000000-0000-4000-8000-0000000000cc" }, "DRAFT");
    for (const fn of [getQuestionApi, (d: Db, dep: string, id: string) => listForecastsApi(d, dep, id, q())]) {
      await expect(fn(db, deploymentId, "00000000-0000-4000-8000-0000000000cc")).rejects.toMatchObject({ code: "QUESTION_NOT_FOUND" });
      await expect(fn(db, deploymentId, "11111111-1111-4111-8111-111111111111")).rejects.toMatchObject({ code: "QUESTION_NOT_FOUND" });
      await expect(fn(db, deploymentId, "no-es-uuid")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    }
    await expect(proofApi(db, deploymentId, "00000000-0000-4000-8000-0000000000cc")).rejects.toMatchObject({ code: "PROOF_NOT_FOUND" });
  });
});

describe("ancla, resolución y prueba", () => {
  it("devuelve el ancla fijada y la resolución con su manifest", async () => {
    await open(fx());
    await setBaseline(db, { questionId: fx().id, probabilityBps: 3158, method: "anchor.v1", sampleSize: 247, fixedAt: 100 });
    const manifest = new TextEncoder().encode('{"hola":1}');
    const evidenceHash = Buffer.from(await crypto.subtle.digest("SHA-256", manifest)).toString("hex");
    await db.query(`insert into resolution_payloads (question_id, evidence_hash, manifest_bytes) values ($1::uuid, $2, $3::bytea)`, [fx().id, evidenceHash, manifest]);
    await db.query(`insert into resolutions (question_id, outcome, evidence_hash, ledger_time, tx_hash, ledger) values ($1::uuid, 1, $2, 99, $3, 9)`, [fx().id, evidenceHash, "cd".repeat(32)]);
    await db.query(`update questions set status = 'RESOLVED' where id = $1::uuid`, [fx().id]);

    const detail = await getQuestionApi(db, deploymentId, fx().id);
    expect(detail.anchor).toEqual({ probabilityBps: 3158, method: "anchor.v1", sampleSize: 247, fixedAt: 100 });
    expect(detail.resolution).toMatchObject({ outcome: "YES", evidenceHash, txHash: "cd".repeat(32), ledgerTime: 99 });

    const proof = await proofApi(db, deploymentId, fx().id);
    expect(proof.manifest).toEqual({ hola: 1 });
    expect(Buffer.from(proof.manifestBytesB64!, "base64").toString()).toBe('{"hola":1}');
    const { bytes, specHash } = await hashQuestionSpec(fx());
    expect(proof.specHash).toBe(specHash);
    expect(Buffer.from(proof.specBytesB64, "base64").equals(Buffer.from(bytes))).toBe(true);
    expect(proof.contractId).toBe(DEPLOYMENT.contractId);
  });
});

describe("evidencia pública", () => {
  it("lista los metadatos y entrega los bytes exactos con su hash, solo de preguntas públicas", async () => {
    const { getEvidenceContentApi, listEvidenceApi } = await import("@/server/api/questions");
    const { insertResolutionEvidence } = await import("@/server/db/resolution");
    await open(fx());
    const bytes = new TextEncoder().encode('{"x":1}');
    const a = await insertResolutionEvidence(db, { questionId: fx().id, purpose: "resolution", sourceUrl: "https://f", sourceLabel: "BCRP", retrievedAt: 5, mime: "application/json", bytes });
    await insertResolutionEvidence(db, { questionId: fx().id, purpose: "forecast", sourceUrl: "https://g", sourceLabel: "BCRP historial", retrievedAt: 3, mime: "application/json", bytes: new TextEncoder().encode("{}") });

    const all = await listEvidenceApi(db, deploymentId, fx().id, q());
    expect(all.items.map((i) => i.purpose)).toEqual(["forecast", "resolution"]);
    const res = await listEvidenceApi(db, deploymentId, fx().id, q({ purpose: "resolution" }));
    expect(res.items).toEqual([expect.objectContaining({ id: a.id, contentHash: a.contentHash, size: bytes.byteLength, contentUrl: `/api/v1/evidence/${a.id}/content` })]);
    await expect(listEvidenceApi(db, deploymentId, fx().id, q({ purpose: "x" }))).rejects.toMatchObject({ code: "INVALID_INPUT" });

    const content = await getEvidenceContentApi(db, deploymentId, a.id);
    expect(Buffer.from(content.bytes).equals(Buffer.from(bytes))).toBe(true);
    expect(content.contentHash).toBe(a.contentHash);
    await expect(getEvidenceContentApi(db, deploymentId, "11111111-1111-4111-8111-111111111111")).rejects.toMatchObject({ code: "PROOF_NOT_FOUND" });

    await db.query(`update questions set status = 'DRAFT'`);
    await expect(getEvidenceContentApi(db, deploymentId, a.id)).rejects.toMatchObject({ code: "PROOF_NOT_FOUND" });
    await expect(listEvidenceApi(db, deploymentId, fx().id, q())).rejects.toMatchObject({ code: "QUESTION_NOT_FOUND" });
  });
});

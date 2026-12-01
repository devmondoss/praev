// Sellado de tesis por el operador: orden de las operaciones y rutas de error,
// con Postgres real (PGlite) y una cadena falsa que registra cada llamada.
import { beforeEach, describe, expect, it } from "vitest";

import { hashQuestionSpec } from "@/domain/questions/spec";
import { chainIdFromUuid } from "@/lib/hash";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ensureDeployment } from "@/server/db/deployments";
import { insertQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import { type ForecastChain, sealForecast } from "@/server/forecasts/seal";

import { migratedDb } from "../helpers/pglite";
import { fx } from "../helpers/specs";

const MAKER = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

class FakeChain implements ForecastChain {
  calls: string[] = [];
  latest = 0;
  stored = new Map<string, string>();
  tamper = false;
  constructor(private db: Db) {}
  async latestSeq() {
    this.calls.push("latestSeq");
    return this.latest;
  }
  async readForecast(_c: string, _f: string, seq: number) {
    this.calls.push("readForecast");
    const c = this.stored.get(String(seq));
    return c ? { commitment: this.tamper ? "00".repeat(32) : c, submittedAt: 1 } : null;
  }
  async submitForecast(a: { seq: number; commitment: string }) {
    // El payload ya debe estar guardado cuando se firma: si la tx sale y la copia no existe, no se podría revelar.
    const [row] = await this.db.query<{ n: unknown }>(`select count(*) as n from thesis_payloads where commitment = $1`, [a.commitment]);
    this.calls.push(`submit(payloadGuardado=${Number(row!.n) === 1})`);
    this.stored.set(String(a.seq), a.commitment);
    return { txHash: "ab".repeat(32), ledger: 5, submittedAt: 1 };
  }
}

const thesis = (over: Record<string, unknown> = {}) => ({
  schema: "praev.thesis.v1",
  questionId: fx().id,
  forecaster: MAKER,
  seq: 1,
  kind: "human",
  probabilityBps: 7000,
  anchorBps: 5000,
  factors: [{ label: "Presión compradora", direction: "up" }],
  evidence: [],
  changeMyMind: "Si el BCRP interviene",
  note: "DEMO",
  informationCutoff: fx().closesAt - 7200,
  agent: null,
  salt: "11".repeat(32),
  ...over,
});

let db: Db;
let chain: FakeChain;
const now = () => fx().closesAt - 3600;
const ports = () => ({ db, chain, now });

beforeEach(async () => {
  db = await migratedDb();
  const deploymentId = await ensureDeployment(db, DEPLOYMENT);
  const { bytes, specHash } = await hashQuestionSpec(fx());
  await insertQuestion(db, { deploymentId, specBytes: bytes, specHash, status: "OPEN" });
  chain = new FakeChain(db);
});

describe("sealForecast", () => {
  it("guarda los bytes ANTES de enviar, relee el contrato y devuelve el compromiso", async () => {
    const result = await sealForecast(ports(), thesis());
    expect(chain.calls).toEqual(["latestSeq", "submit(payloadGuardado=true)", "readForecast"]);
    expect(result).toMatchObject({ txHash: "ab".repeat(32), ledger: 5 });
    expect(result.commitment).toMatch(/^[0-9a-f]{64}$/);
    expect(await chainIdFromUuid(fx().id)).toHaveLength(64);
  });

  it("exige que seq sea el siguiente de la cadena y no toca nada si no lo es", async () => {
    chain.latest = 2;
    await expect(sealForecast(ports(), thesis({ seq: 1 }))).rejects.toThrow(/no es el siguiente de la cadena/);
    expect(chain.calls).toEqual(["latestSeq"]);
    const [n] = await db.query<{ n: unknown }>(`select count(*) as n from thesis_payloads`);
    expect(Number(n!.n)).toBe(0);
    await sealForecast(ports(), thesis({ seq: 3 }));
  });

  it("rechaza una pregunta cerrada, inexistente, no abierta o una tesis inválida antes de la cadena", async () => {
    await expect(sealForecast({ ...ports(), now: () => fx().closesAt }, thesis())).rejects.toThrow(/plazo/);
    await expect(sealForecast(ports(), thesis({ questionId: "00000000-0000-4000-8000-000000000999" }))).rejects.toThrow(/no existe/);
    await expect(sealForecast(ports(), thesis({ probabilityBps: 10_001 }))).rejects.toThrow();
    await expect(sealForecast(ports(), thesis({ informationCutoff: now() + 10 }))).rejects.toThrow(/futuro/);
    await db.query(`update questions set status = 'CANCELLED'`);
    await expect(sealForecast(ports(), thesis())).rejects.toThrow(/CANCELLED/);
    expect(chain.calls).toEqual([]);
  });

  it("si el contrato no tiene el compromiso esperado tras SUCCESS, falla", async () => {
    chain.tamper = true;
    await expect(sealForecast(ports(), thesis())).rejects.toThrow(/no tiene el compromiso esperado/);
  });
});

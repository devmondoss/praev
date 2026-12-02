import { beforeEach, describe, expect, it } from "vitest";

import { sealThesis } from "@/domain/forecasts/thesis";
import { hashQuestionSpec } from "@/domain/questions/spec";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { getMakerApi, listMakersApi } from "@/server/api/makers";
import { setBaseline } from "@/server/db/baselines";
import { ensureDeployment } from "@/server/db/deployments";
import { insertQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import { insertThesisPayload } from "@/server/db/theses";

import { migratedDb } from "../helpers/pglite";
import { rain } from "../helpers/specs";

const A = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
let db: Db;
let deploymentId: string;

beforeEach(async () => {
  db = await migratedDb();
  deploymentId = await ensureDeployment(db, DEPLOYMENT);
  const spec = rain();
  const { bytes, specHash } = await hashQuestionSpec(spec);
  await insertQuestion(db, { deploymentId, specBytes: bytes, specHash, status: "OPEN" });
  await setBaseline(db, { questionId: spec.id, probabilityBps: 5000, method: "control", sampleSize: 0, fixedAt: 1 });
  const sealed = await sealThesis({
    schema: "praev.thesis.v1", questionId: spec.id, forecaster: A, seq: 1, kind: "human", probabilityBps: 7000, anchorBps: null,
    factors: [], evidence: [], changeMyMind: "", note: "", informationCutoff: spec.closesAt - 100, agent: null, salt: "11".repeat(32),
  });
  await insertThesisPayload(db, { questionId: spec.id, address: A, seq: 1, commitment: sealed.commitment, bytes: sealed.bytes, source: "prepare" });
  await db.query(`insert into forecasts (question_id, address, seq, commitment, ledger_time, tx_hash, ledger) values ($1::uuid, $2, 1, $3, 5, $4, 5)`, [spec.id, A, sealed.commitment, "ab".repeat(32)]);
});

describe("API de makers", () => {
  it("sin preguntas resueltas no hay historial puntuado, y el historial no revela la probabilidad", async () => {
    expect((await listMakersApi(db, deploymentId, new URLSearchParams({ mode: "DEMO" }))).items).toEqual([]);
    const profile = await getMakerApi(db, deploymentId, A);
    expect(profile.stats).toEqual([]);
    expect(profile.history).toHaveLength(1);
    expect(profile.history[0]!.scored).toBeNull();
    expect(JSON.stringify(profile)).not.toMatch(/probabilityBps/);
  });

  it("con la pregunta resuelta aparece en DEMO y no en LIVE, con Brier y skill exactos", async () => {
    await db.query(`insert into resolutions (question_id, outcome, evidence_hash, ledger_time, tx_hash, ledger) values ($1::uuid, 1, $2, 1, $3, 1)`, [rain().id, "aa".repeat(32), "bb".repeat(32)]);
    const demo = await listMakersApi(db, deploymentId, new URLSearchParams({ mode: "DEMO" }));
    expect(demo.items).toHaveLength(1);
    expect(demo.items[0]).toMatchObject({ address: A, n: 1, provisional: true, mode: "DEMO" });
    expect(demo.items[0]!.brier).toBeCloseTo(0.09, 10);
    expect(demo.items[0]!.skill).toBeCloseTo(0.64, 10);
    expect((await listMakersApi(db, deploymentId, new URLSearchParams())).items).toEqual([]); // por defecto LIVE
    const profile = await getMakerApi(db, deploymentId, A);
    expect(profile.history[0]!.scored).toEqual({ mode: "DEMO", probabilityBps: 7000, outcome: "YES" });
  });

  it("el perfil trae los pares, la calibración y el P&L como no disponibles, y filtra por categoría", async () => {
    await db.query(`insert into resolutions (question_id, outcome, evidence_hash, ledger_time, tx_hash, ledger) values ($1::uuid, 1, $2, 1, $3, 1)`, [rain().id, "aa".repeat(32), "bb".repeat(32)]);
    const profile = await getMakerApi(db, deploymentId, A);
    expect(profile.stats[0]).toMatchObject({ versusConsensus: null, versusAi: null, calibration: null, pnl: null });
    const climate = await getMakerApi(db, deploymentId, A, new URLSearchParams({ category: "climate_environment" }));
    expect(climate.category).toBe("climate_environment");
    expect(climate.stats).toHaveLength(1);
    const finance = await getMakerApi(db, deploymentId, A, new URLSearchParams({ category: "economy_finance" }));
    expect(finance.stats).toEqual([]);
    await expect(getMakerApi(db, deploymentId, A, new URLSearchParams({ category: "otra" }))).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("rechaza una dirección inválida y un modo fuera de la lista", async () => {
    await expect(getMakerApi(db, deploymentId, "no-es-g")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(listMakersApi(db, deploymentId, new URLSearchParams({ mode: "X" }))).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });
});

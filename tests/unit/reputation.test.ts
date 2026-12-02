// Perfil del maker: ejemplos exactos de 04-domain/10-reputation y la lectura desde Postgres.
import { beforeEach, describe, expect, it } from "vitest";

import { brier, calibration, hitRate, lossUnits, MIN_SAMPLE, type ScoredThesis, skillVsBaseline, statsByMaker, versusPeers } from "@/domain/reputation/metrics";
import { sealThesis } from "@/domain/forecasts/thesis";
import { hashQuestionSpec } from "@/domain/questions/spec";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { setBaseline } from "@/server/db/baselines";
import { ensureDeployment } from "@/server/db/deployments";
import { insertQuestion } from "@/server/db/questions";
import { listScoredTheses } from "@/server/db/scoring";
import type { Db } from "@/server/db/sql";
import { insertThesisPayload } from "@/server/db/theses";

import { migratedDb } from "../helpers/pglite";
import { fx, rain } from "../helpers/specs";

const t = (over: Partial<ScoredThesis> = {}): ScoredThesis => ({
  questionId: "q1",
  address: "A",
  kind: "human",
  mode: "DEMO",
  category: "climate_environment",
  probabilityBps: 7000,
  baselineBps: 5000,
  outcome: 1,
  ...over,
});

describe("Brier y skill (ejemplos del documento)", () => {
  it("y=1: A=.7 → .09; B=.6 → .16; ancla .5 → .25; y=0, p=.7 → .49; extremos 0 y 1", () => {
    expect(brier([{ probabilityBps: 7000, outcome: 1 }])).toBeCloseTo(0.09, 10);
    expect(brier([{ probabilityBps: 6000, outcome: 1 }])).toBeCloseTo(0.16, 10);
    expect(brier([{ probabilityBps: 5000, outcome: 1 }])).toBeCloseTo(0.25, 10);
    expect(brier([{ probabilityBps: 7000, outcome: 0 }])).toBeCloseTo(0.49, 10);
    expect(brier([{ probabilityBps: 10_000, outcome: 1 }])).toBe(0);
    expect(brier([{ probabilityBps: 10_000, outcome: 0 }])).toBe(1);
    expect(lossUnits(10_000, 0)).toBe(100_000_000);
    expect(brier([])).toBeNull();
  });

  it("skill = 1 − BS/BS_ancla sobre el mismo subconjunto; N/D sin ancla o con ancla perfecta", () => {
    expect(skillVsBaseline([t()])).toBeCloseTo(1 - 0.09 / 0.25, 10);
    expect(skillVsBaseline([t({ baselineBps: null })])).toBeNull();
    expect(skillVsBaseline([t({ baselineBps: 10_000, outcome: 1 })])).toBeNull(); // BS_ancla = 0
    expect(skillVsBaseline([])).toBeNull();
    // Solo cuentan las filas con ancla: una sin ancla no contamina el cociente.
    expect(skillVsBaseline([t(), t({ questionId: "q2", baselineBps: null, probabilityBps: 0 })])).toBeCloseTo(1 - 0.09 / 0.25, 10);
  });
});

describe("tasa de acierto", () => {
  it("p = 5000 se excluye del denominador y se cuenta aparte", () => {
    const r = hitRate([
      { probabilityBps: 7000, outcome: 1 },
      { probabilityBps: 3000, outcome: 0 },
      { probabilityBps: 7000, outcome: 0 },
      { probabilityBps: 5000, outcome: 1 },
    ]);
    expect(r).toEqual({ hits: 2, decided: 3, undecided: 1, rate: 2 / 3 });
    expect(hitRate([]).rate).toBeNull();
    expect(hitRate([{ probabilityBps: 5000, outcome: 0 }]).rate).toBeNull();
  });
});

describe("statsByMaker", () => {
  it("separa DEMO de LIVE, marca provisional con n < 20 y cuenta preguntas únicas", () => {
    const stats = statsByMaker([t(), t({ questionId: "q2", probabilityBps: 4000, outcome: 0 }), t({ mode: "LIVE", questionId: "q3" }), t({ address: "B", kind: "agent" })]);
    expect(stats.map((s) => `${s.mode}:${s.address}:${s.n}`)).toEqual(["DEMO:A:2", "DEMO:B:1", "LIVE:A:1"]);
    expect(stats.every((s) => s.provisional)).toBe(true);
    expect(MIN_SAMPLE).toBe(20);
    const many = statsByMaker(Array.from({ length: 20 }, (_, i) => t({ questionId: `q${i}` })));
    expect(many[0]).toMatchObject({ n: 20, provisional: false });
  });
});

describe("listScoredTheses (Postgres)", () => {
  let db: Db;
  let deploymentId: string;
  const A = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
  const B = "GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK";

  beforeEach(async () => {
    db = await migratedDb();
    deploymentId = await ensureDeployment(db, DEPLOYMENT);
  });

  async function seal(spec: ReturnType<typeof rain>, address: string, seq: number, p: number, kind: "human" | "agent" = "human") {
    const sealed = await sealThesis({
      schema: "praev.thesis.v1",
      questionId: spec.id,
      forecaster: address,
      seq,
      kind,
      probabilityBps: p,
      anchorBps: null,
      factors: [],
      evidence: [],
      changeMyMind: "",
      note: "",
      informationCutoff: spec.closesAt - 100,
      agent: kind === "agent" ? { model: "m", provider: "p", promptVersion: "v1" } : null,
      salt: `${seq}`.repeat(64).slice(0, 64),
    });
    await insertThesisPayload(db, { questionId: spec.id, address, seq, commitment: sealed.commitment, bytes: sealed.bytes, source: "prepare" });
    await db.query(`insert into forecasts (question_id, address, seq, commitment, ledger_time, tx_hash, ledger) values ($1::uuid, $2, $3::integer, $4, 5, $5, 5)`, [
      spec.id, address, seq, sealed.commitment, `${seq}${p}`.padEnd(64, "a"),
    ]);
  }
  async function open(spec: ReturnType<typeof rain>) {
    const { bytes, specHash } = await hashQuestionSpec(spec);
    await insertQuestion(db, { deploymentId, specBytes: bytes, specHash, status: "OPEN" });
  }
  const resolve = (id: string, outcome: 0 | 1 | 2) =>
    db.query(`insert into resolutions (question_id, outcome, evidence_hash, ledger_time, tx_hash, ledger) values ($1::uuid, $2::smallint, $3, 1, $4, 1)`, [id, outcome, "aa".repeat(32), "bb".repeat(32)]);

  it("toma la última versión sellada, el outcome 0/1 y el ancla fijada; ignora INVALID y no resueltas", async () => {
    const spec = rain();
    await open(spec);
    await setBaseline(db, { questionId: spec.id, probabilityBps: 5000, method: "control", sampleSize: 0, fixedAt: 1 });
    await seal(spec, A, 1, 3000);
    await seal(spec, A, 2, 7000); // gana la última versión
    await seal(spec, B, 1, 6000, "agent");
    await resolve(spec.id, 1);

    const other = { ...fx(), id: "00000000-0000-4000-8000-0000000000dd" };
    await open(other);
    await seal(other, A, 1, 9000);
    await resolve(other.id, 2); // invalidada: no puntúa

    const pending = { ...fx(), id: "00000000-0000-4000-8000-0000000000ee" };
    await open(pending);
    await seal(pending, A, 1, 9000); // sin resolver: no puntúa

    const scored = await listScoredTheses(db, deploymentId);
    expect(scored.map((s) => [s.address.slice(0, 3), s.probabilityBps, s.outcome, s.baselineBps, s.kind, s.mode])).toEqual([
      ["GAA", 7000, 1, 5000, "human", "DEMO"],
      ["GCJ", 6000, 1, 5000, "agent", "DEMO"],
    ]);
    expect((await listScoredTheses(db, deploymentId, B)).map((s) => s.address)).toEqual([B]);
  });

  it("un compromiso sin su payload revelado no puntúa", async () => {
    const spec = rain();
    await open(spec);
    await db.query(`insert into forecasts (question_id, address, seq, commitment, ledger_time, tx_hash, ledger) values ($1::uuid, $2, 1, $3, 5, $4, 5)`, [spec.id, A, "ee".repeat(32), "dd".repeat(32)]);
    await resolve(spec.id, 1);
    expect(await listScoredTheses(db, deploymentId)).toEqual([]);
  });
});

describe("frente a los pares y calibración (ADR-029)", () => {
  const set = [
    t({ questionId: "q1", address: "A", probabilityBps: 7000, outcome: 1 }),
    t({ questionId: "q1", address: "B", probabilityBps: 6000, outcome: 1 }),
    t({ questionId: "q1", address: "C", probabilityBps: 8000, outcome: 1 }),
    t({ questionId: "q1", address: "IA", kind: "agent", probabilityBps: 5000, outcome: 1 }),
    t({ questionId: "q2", address: "A", probabilityBps: 3000, outcome: 0 }),
  ];

  it("compara con la mediana de los demás humanos solo en preguntas en común", () => {
    const vs = versusPeers(set, "A", "DEMO", "human")!;
    expect(vs.n).toBe(1); // q2 no tiene otros humanos
    expect(vs.own).toBeCloseTo(0.09, 10);
    expect(vs.peer).toBeCloseTo(0.09, 10); // mediana de B (.6) y C (.8) = .70 → (1 − .7)² = .09
    expect(vs.edge).toBeCloseTo(0, 10); // empate exacto con el consenso
  });

  it("compara con la IA, y devuelve null sin pares o sin tesis propias", () => {
    const ai = versusPeers(set, "A", "DEMO", "agent")!;
    expect(ai).toMatchObject({ n: 1 });
    expect(ai.peer).toBeCloseTo(0.25, 10);
    expect(ai.edge).toBeGreaterThan(0); // A (.7) mejor que la IA (.5) en q1
    expect(versusPeers(set, "A", "LIVE", "human")).toBeNull();
    expect(versusPeers(set, "NADIE", "DEMO", "human")).toBeNull();
    expect(versusPeers([t({ address: "A" })], "A", "DEMO", "agent")).toBeNull();
  });

  it("nunca mezcla LIVE con DEMO ni se compara consigo mismo", () => {
    const mixed = [t({ questionId: "q1", address: "A" }), t({ questionId: "q1", address: "B", mode: "LIVE" })];
    expect(versusPeers(mixed, "A", "DEMO", "human")).toBeNull();
    expect(versusPeers([t({ questionId: "q1", address: "A" }), t({ questionId: "q1", address: "A" })], "A", "DEMO", "human")).toBeNull();
  });

  it("la calibración exige el n mínimo y agrupa en tramos de 20 puntos", () => {
    const few = Array.from({ length: MIN_SAMPLE - 1 }, (_, i) => t({ questionId: `q${i}` }));
    expect(calibration(few)).toBeNull();
    const enough = [
      ...Array.from({ length: 10 }, (_, i) => t({ questionId: `a${i}`, probabilityBps: 1000, outcome: i === 0 ? 1 : 0 })),
      ...Array.from({ length: 10 }, (_, i) => t({ questionId: `b${i}`, probabilityBps: 10_000, outcome: 1 })),
    ];
    const bins = calibration(enough)!;
    expect(bins).toHaveLength(2);
    expect(bins[0]).toMatchObject({ fromBps: 0, toBps: 2000, n: 10, meanBps: 1000, observedBps: 1000 });
    expect(bins[1]).toMatchObject({ fromBps: 8000, toBps: 10_000, n: 10, observedBps: 10_000 }); // 100 % entra en el último tramo
  });
});

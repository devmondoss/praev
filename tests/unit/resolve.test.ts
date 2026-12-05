// HU-24: preparación y ejecución de resoluciones con Postgres real (PGlite),
// la muestra real de BCRP y una cadena falsa que registra cada llamada.
import { readFileSync } from "node:fs";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { fxDailySpec } from "@/domain/questions/templates/fx-daily";
import { precipitationSpec } from "@/domain/questions/templates/precipitation";
import { hashQuestionSpec, parseQuestionSpec, type QuestionSpec } from "@/domain/questions/spec";
import { chainIdFromUuid, sha256Hex } from "@/lib/hash";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ensureDeployment } from "@/server/db/deployments";
import { insertQuestion } from "@/server/db/questions";
import { getResolutionPayload, listResolvable } from "@/server/db/resolution";
import type { Db } from "@/server/db/sql";
import { executeResolution, prepareResolution, type ResolutionChain } from "@/server/oracle/resolve";

import { migratedDb } from "../helpers/pglite";
import { CURATOR, RESOLVER } from "../helpers/specs";

const BCRP = new Uint8Array(readFileSync(path.resolve(__dirname, "../../fixtures/sources/bcrp/PD04638PD-2026-11-12_2026-11-28.json")));
const ID = "3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c";

class FakeChain implements ResolutionChain {
  calls: string[] = [];
  stored: { outcome: number; evidenceHash: string } | null = null;
  tamper = false;
  constructor(public time: number) {}
  async ledgerTime() {
    return this.time;
  }
  async readResolution() {
    return this.tamper && this.stored ? { ...this.stored, evidenceHash: "00".repeat(32) } : this.stored;
  }
  async resolve(a: { chainId: string; outcome: 0 | 1; evidenceHash: string }) {
    this.calls.push(`resolve:${a.outcome}`);
    this.stored = { outcome: a.outcome, evidenceHash: a.evidenceHash };
    return { txHash: "ab".repeat(32), ledger: 7 };
  }
  async invalidate(a: { chainId: string; evidenceHash: string }) {
    this.calls.push("invalidate");
    this.stored = { outcome: 2, evidenceHash: a.evidenceHash };
    return { txHash: "cd".repeat(32), ledger: 8 };
  }
}

let db: Db;

async function open(spec: QuestionSpec) {
  const { bytes, specHash } = await hashQuestionSpec(spec);
  await insertQuestion(db, { deploymentId: await ensureDeployment(db, DEPLOYMENT), specBytes: bytes, specHash, status: "OPEN" });
  return spec;
}

/** Pregunta real de tipo de cambio sobre el 25 nov (valor 3,49157…) con la muestra de BCRP. */
const fx25 = (threshold: string) =>
  fxDailySpec({ id: ID, date: "2026-11-25", threshold, country: "PE", mode: "LIVE", curator: CURATOR, resolver: RESOLVER });

const ports = (chain: FakeChain, now = 1) => ({
  db,
  chain,
  fetch: { now: () => now, fetchBytes: async () => ({ bytes: BCRP, mime: "application/json" }) },
});

beforeEach(async () => {
  db = await migratedDb();
});

describe("tipo de cambio LIVE con la muestra real del BCRP", () => {
  it("antes de resolveAfter espera, sin consultar la fuente", async () => {
    const spec = await open(fx25("3.485"));
    const chain = new FakeChain(spec.resolveAfter - 10);
    const p = await prepareResolution({ ...ports(chain), fetch: { now: () => 1, fetchBytes: async () => { throw new Error("no debe consultar"); } } }, ID);
    expect(p).toMatchObject({ readiness: "too_early", action: null });
    expect(p.note).toMatch(/10 s/);
  });

  it("25 nov = 3,49157…: umbral 3,485 → YES con hash del manifest; 3,492 → NO", async () => {
    const spec = await open(fx25("3.485"));
    const p = await prepareResolution(ports(new FakeChain(spec.resolveAfter + 60)), ID);
    expect(p).toMatchObject({ readiness: "ready", action: "resolve" });
    expect(p.result).toMatchObject({ outcome: "YES", total: 349_157_142_857_143 });
    expect(p.evidenceHash).toBe(await sha256Hex(p.manifestBytes!));
    expect(p.manifest!.evidence[0]!.sha256).toBe(await sha256Hex(BCRP));

    db = await migratedDb();
    const spec2 = await open(fx25("3.492"));
    const no = await prepareResolution(ports(new FakeChain(spec2.resolveAfter + 60)), ID);
    expect(no.result!.outcome).toBe("NO");
  });

  it("si la fuente aún no publica el día, espera en vez de invalidar", async () => {
    const spec = await open(fxDailySpec({ id: ID, date: "2026-12-02", threshold: "3.5", country: "PE", mode: "LIVE", curator: CURATOR, resolver: RESOLVER }));
    const p = await prepareResolution(ports(new FakeChain(spec.resolveAfter + 3600)), ID);
    expect(p).toMatchObject({ readiness: "pending_data", action: null });
    expect(p.result).toMatchObject({ outcome: "INVALID", invalidKind: "missing" });
  });

  it("vencido resolveBy sin dato, solo se puede invalidar (nunca un NO)", async () => {
    const spec = await open(fxDailySpec({ id: ID, date: "2026-12-02", threshold: "3.5", country: "PE", mode: "LIVE", curator: CURATOR, resolver: RESOLVER }));
    const chain = new FakeChain(spec.resolveBy + 1);
    const p = await prepareResolution(ports(chain), ID);
    expect(p).toMatchObject({ readiness: "ready", action: "invalidate" });
    const done = await executeResolution(ports(chain), p);
    expect(chain.calls).toEqual(["invalidate"]);
    expect(done.action).toBe("invalidate");
  });

  it("ejecutar guarda evidencia y manifest ANTES de firmar y relee la cadena", async () => {
    const spec = await open(fx25("3.485"));
    const chain = new FakeChain(spec.resolveAfter + 60);
    const p = await prepareResolution(ports(chain), ID);
    const done = await executeResolution(ports(chain), p);
    expect(chain.calls).toEqual(["resolve:1"]);
    expect(done.txHash).toBe("ab".repeat(32));

    const stored = await getResolutionPayload(db, ID, done.evidenceHash);
    expect(stored).not.toBeNull();
    expect(await sha256Hex(stored!)).toBe(done.evidenceHash);
    const [ev] = await db.query<{ content_hash: string; purpose: string }>(`select content_hash, purpose from evidence`);
    expect(ev).toEqual({ content_hash: await sha256Hex(BCRP), purpose: "resolution" });
  });

  it("si el contrato no refleja lo esperado tras SUCCESS, falla", async () => {
    const spec = await open(fx25("3.485"));
    const chain = new FakeChain(spec.resolveAfter + 60);
    const p = await prepareResolution(ports(chain), ID);
    chain.tamper = true;
    await expect(executeResolution(ports(chain), p)).rejects.toThrow(/no tiene la resolución esperada/);
  });

  it("una pregunta ya resuelta en la cadena o no OPEN no se vuelve a firmar", async () => {
    const spec = await open(fx25("3.485"));
    const chain = new FakeChain(spec.resolveAfter + 60);
    chain.stored = { outcome: 1, evidenceHash: "aa".repeat(32) };
    expect((await prepareResolution(ports(chain), ID)).readiness).toBe("already_resolved");
    await db.query(`update questions set status = 'CANCELLED'`);
    chain.stored = null;
    const p = await prepareResolution(ports(chain), ID);
    expect(p.readiness).toBe("not_open");
    await expect(executeResolution(ports(chain), p)).rejects.toThrow(/no está lista/);
  });

  it("una fuente LIVE sin adaptador no se improvisa", async () => {
    const br = fxDailySpec({ id: ID, date: "2026-11-25", threshold: "5.65", country: "BR", mode: "LIVE", curator: CURATOR, resolver: RESOLVER });
    await open(br);
    await expect(prepareResolution(ports(new FakeChain(br.resolveAfter + 60)), ID)).rejects.toThrow(/sin adaptador/);
  });
});

describe("lluvia DEMO con fixture etiquetado", () => {
  const demo = () =>
    precipitationSpec({ id: ID, mode: "DEMO", thresholdMm: "25", closesAt: 1000, observationStart: 1000, observationEnd: 1120, curator: CURATOR, resolver: RESOLVER });

  it("12 + 16 mm = 28 > 25 → YES con aviso de simulación; 10 + 15 = 25 → NO", async () => {
    await open(demo());
    const yes = await prepareResolution(ports(new FakeChain(2000)), ID);
    expect(yes.result).toMatchObject({ outcome: "YES", total: 280 });
    expect(yes.manifest!.notice).toBe("Simulación técnica, no observación oficial");

    const no = await prepareResolution(
      { ...ports(new FakeChain(2000)), fetch: { now: () => 1, demoValues: ["10.0", "15.0"] } },
      ID,
    );
    expect(no.result).toMatchObject({ outcome: "NO", total: 250 });
  });
});

describe("lote de preguntas vencidas", () => {
  it("lista solo las OPEN con ventana abierta y sin resolución", async () => {
    const a = await open(fx25("3.485"));
    expect(await listResolvable(db, await ensureDeployment(db, DEPLOYMENT), a.resolveAfter - 1, "fx_daily")).toEqual([]);
    expect(await listResolvable(db, await ensureDeployment(db, DEPLOYMENT), a.resolveAfter, "fx_daily")).toEqual([ID]);
    expect(await listResolvable(db, await ensureDeployment(db, DEPLOYMENT), a.resolveAfter, "precipitation")).toEqual([]);
    await db.query(
      `insert into resolutions (question_id, outcome, evidence_hash, ledger_time, tx_hash, ledger) values ($1::uuid, 1, $2, 1, $3, 1)`,
      [ID, "aa".repeat(32), "bb".repeat(32)],
    );
    expect(await listResolvable(db, await ensureDeployment(db, DEPLOYMENT), a.resolveAfter, "fx_daily")).toEqual([]);
    expect(await chainIdFromUuid(ID)).toHaveLength(64);
  });
});

describe("pregunta binaria sin adaptador", () => {
  const catalog = JSON.parse(readFileSync(path.resolve(__dirname, "../../data/questions/catalogo-2026-12.json"), "utf8")) as { unit: string }[];

  it("1 es SÍ y 0 es NO, y no sustituye a una fuente con adaptador", async () => {
    const raw = catalog.find((spec) => spec.unit.startsWith("evento (1=sí"));
    const spec = await open(parseQuestionSpec({ ...raw, id: ID }));
    const evidence = new TextEncoder().encode("comunicado oficial archivado por el operador");
    const chain = new FakeChain(spec.resolveAfter + 60);
    const yes = await prepareResolution(
      { db, chain, fetch: { now: () => 1, manual: { value: 1, bytes: evidence, mime: "text/plain" } } },
      ID,
    );
    expect(yes.result).toMatchObject({ outcome: "YES", total: 1 });
    expect(yes.evidence[0]?.label).toMatch(/sí \(1\)/);

    db = await migratedDb();
    await open(spec);
    const no = await prepareResolution(
      { db, chain: new FakeChain(spec.resolveAfter + 60), fetch: { now: () => 1, manual: { value: 0, bytes: evidence, mime: "text/plain" } } },
      ID,
    );
    expect(no.result).toMatchObject({ outcome: "NO", total: 0 });

    db = await migratedDb();
    const fx = await open(fx25("3.485"));
    await expect(
      prepareResolution(
        { ...ports(new FakeChain(fx.resolveAfter + 60)), fetch: { now: () => 1, manual: { value: 1, bytes: evidence, mime: "text/plain" } } },
        ID,
      ),
    ).rejects.toThrow(/adaptador automático/);
  });
});

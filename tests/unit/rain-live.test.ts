// Lluvia LIVE (SENAMHI): plantilla, ancla por ventanas y resolución con la muestra real.
import { readFileSync } from "node:fs";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { parseSenamhi } from "@/domain/oracle/adapters/senamhi";
import { anchorPrecipitation } from "@/domain/questions/anchor";
import { hashQuestionSpec } from "@/domain/questions/spec";
import { PRECIPITATION_STATIONS, precipitationSpec } from "@/domain/questions/templates/precipitation";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ensureDeployment } from "@/server/db/deployments";
import { insertQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import { senamhiUrl } from "@/server/oracle/fetchers";
import { executeResolution, prepareResolution, type ResolutionChain } from "@/server/oracle/resolve";
import { planAnchor } from "@/server/questions/anchor";

import { migratedDb } from "../helpers/pglite";
import { CURATOR, PET, RESOLVER } from "../helpers/specs";

const SAMPLE = new Uint8Array(readFileSync(path.resolve(__dirname, "../../fixtures/sources/senamhi/chulucanas-precip-2026-11-20_2026-11-27.json")));
const ID = "5c1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c";
const H = 3600;
const opts = { stationId: PRECIPITATION_STATIONS.chulucanas.wigos, variable: PRECIPITATION_STATIONS.chulucanas.variable, scale: 10 };

/** Pregunta LIVE de 24 h (día PET) sobre una fecha que cae dentro de la muestra real. */
const live = (date: string, mm = "1") =>
  precipitationSpec({
    id: ID,
    mode: "LIVE",
    thresholdMm: mm,
    closesAt: PET(`${date}T00:00:00`) - 86_400,
    observationStart: PET(`${date}T00:00:00`),
    observationEnd: PET(`${date}T00:00:00`) + 86_400,
    curator: CURATOR,
    resolver: RESOLVER,
  });

describe("plantilla LIVE de lluvia", () => {
  it("usa SENAMHI con HTTPS, la estación y espera 1 h tras el fin de la ventana", () => {
    const spec = live("2026-12-02");
    expect(spec).toMatchObject({ mode: "LIVE", country: "PE", region: "Piura", aggregation: "sum", missingPolicy: "partial_yes_else_invalidate", scale: 10, thresholdScaled: 10 });
    expect(spec.source).toMatchObject({ name: "SENAMHI" });
    expect(spec.source.url.startsWith("https://wis.senamhi.gob.pe/")).toBe(true);
    expect(spec.source.stationOrSeries).toContain(PRECIPITATION_STATIONS.chulucanas.wigos);
    expect(spec.title.startsWith("DEMO")).toBe(false);
    expect(spec.title).toContain("Chulucanas");
    expect(spec.resolveAfter).toBe(spec.observationEnd + H);
    expect(spec.humanImpact).toBe("");
  });

  it("el DEMO sigue con su fixture etiquetado y sin SENAMHI", () => {
    const demo = precipitationSpec({ id: ID, mode: "DEMO", thresholdMm: "25", closesAt: 1000, observationStart: 1000, observationEnd: 1120, curator: CURATOR, resolver: RESOLVER });
    expect(demo.source.name).toBe("Fixture praev");
    expect(demo.title.startsWith("DEMO: ")).toBe(true);
  });

  it("la URL consulta la estación y el rango exactos", () => {
    const url = senamhiUrl(PRECIPITATION_STATIONS.chulucanas, 1_795_000_000, 1_795_086_400);
    expect(url).toContain("wigos_station_identifier=0-604-1-08602104");
    expect(url).toContain("name=total_precipitation_or_total_water_equivalent");
    expect(url).toMatch(/datetime=\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/);
    expect(url.endsWith("&limit=1000")).toBe(true);
  });
});

/** Historial sintético: `days` días de datos horarios; cada día suma `daily(i)` décimas en su primera hora. */
function history(start: number, days: number, daily: (i: number) => number, skip: (t: number) => boolean = () => false) {
  const out: { start: number; end: number; value: number | null }[] = [];
  for (let d = 0; d < days; d++) {
    for (let h = 0; h < 24; h++) {
      const s = start + d * 86_400 + h * H;
      if (skip(s)) continue;
      out.push({ start: s, end: s + H, value: h === 0 ? daily(d) : 0 });
    }
  }
  return out;
}

describe("anchorPrecipitation", () => {
  const day = PET("2026-12-02T00:00:00");
  const window = { observationStart: day, observationEnd: day + 86_400 };

  it("cuenta la fracción de ventanas alineadas que superaron el umbral", () => {
    // 60 días a partir de las 00:00 PET; cada 4.º día llueve 20 mm (200 décimas).
    const obs = history(day - 60 * 86_400, 60, (i) => (i % 4 === 0 ? 200 : 0));
    const a = anchorPrecipitation({ observations: obs, thresholdScaled: 100, ...window });
    expect(a).toMatchObject({ method: "anchor.v1", sampleSize: 60, probabilityBps: 2500 });
  });

  it("solo cuentan las ventanas con todas sus horas: un hueco no es lluvia cero", () => {
    const hole = day - 30 * 86_400 + 5 * H;
    const obs = history(day - 60 * 86_400, 60, () => 200, (t) => t === hole);
    const a = anchorPrecipitation({ observations: obs, thresholdScaled: 100, ...window });
    expect(a.sampleSize).toBe(59);
    expect(a.probabilityBps).toBe(10_000);
  });

  it("alinea las ventanas con la de la pregunta aunque el historial empiece a otra hora", () => {
    // Historial de 60 días que empieza 7 h después de la hora de la pregunta: la primera ventana
    // alineada empieza 17 h después del inicio, así que caben 59 ventanas completas (no 60).
    const obs = history(day - 60 * 86_400 + 7 * H, 60, () => 0).map((o) => ({ ...o, value: 10 }));
    const a = anchorPrecipitation({ observations: obs, thresholdScaled: 100, ...window });
    expect(a).toMatchObject({ method: "anchor.v1", sampleSize: 59, probabilityBps: 10_000 });
  });

  it("con menos de 30 ventanas completas usa el control etiquetado; sin datos también", () => {
    const short = anchorPrecipitation({ observations: history(day - 20 * 86_400, 20, () => 200), thresholdScaled: 100, ...window });
    expect(short).toMatchObject({ method: "control", probabilityBps: 5000, sampleSize: 20 });
    expect(anchorPrecipitation({ observations: [], thresholdScaled: 100, ...window })).toMatchObject({ method: "control", sampleSize: 0 });
    expect(anchorPrecipitation({ observations: history(0, 40, () => 0), thresholdScaled: 1, observationStart: 0, observationEnd: 1800 })).toMatchObject({ method: "control" });
  });

  it("con la muestra real de 8 días no alcanza 30 ventanas: control", () => {
    const real = parseSenamhi(SAMPLE, opts);
    const a = anchorPrecipitation({ observations: real, thresholdScaled: 10, observationStart: PET("2026-11-22T00:00:00"), observationEnd: PET("2026-11-23T00:00:00") });
    expect(a.method).toBe("control");
    expect(a.sampleSize).toBeLessThan(30);
  });
});

describe("planAnchor LIVE de lluvia", () => {
  it("pide el historial en tramos de 40 días a SENAMHI y devuelve su evidencia", async () => {
    const urls: string[] = [];
    const now = PET("2026-12-01T12:00:00");
    const plan = await planAnchor(live("2026-12-02"), {
      now: () => now,
      fetchBytes: async (url) => {
        urls.push(url);
        return { bytes: SAMPLE, mime: "application/geo+json" };
      },
    });
    expect(urls).toHaveLength(4); // 150 días en tramos de 40
    expect(urls.every((u) => u.startsWith("https://wis.senamhi.gob.pe/oapi/"))).toBe(true);
    expect(plan.evidence).toHaveLength(4);
    expect(plan.anchor.method).toBe("control"); // la muestra es corta: se etiqueta como control
  });
});

describe("resolución de lluvia LIVE con la muestra real", () => {
  let db: Db;
  beforeEach(async () => {
    db = await migratedDb();
  });

  class FakeChain implements ResolutionChain {
    stored: { outcome: number; evidenceHash: string } | null = null;
    constructor(public time: number) {}
    async ledgerTime() {
      return this.time;
    }
    async readResolution() {
      return this.stored;
    }
    async resolve(a: { outcome: 0 | 1; evidenceHash: string }) {
      this.stored = { outcome: a.outcome, evidenceHash: a.evidenceHash };
      return { txHash: "ab".repeat(32), ledger: 1 };
    }
    async invalidate(a: { evidenceHash: string }) {
      this.stored = { outcome: 2, evidenceHash: a.evidenceHash };
      return { txHash: "cd".repeat(32), ledger: 2 };
    }
  }

  async function open(date: string, mm: string) {
    const spec = live(date, mm);
    const { bytes, specHash } = await hashQuestionSpec(spec);
    await insertQuestion(db, { deploymentId: await ensureDeployment(db, DEPLOYMENT), specBytes: bytes, specHash, status: "OPEN" });
    return spec;
  }
  const ports = (chain: FakeChain) => ({ db, chain, fetch: { now: () => 1, fetchBytes: async () => ({ bytes: SAMPLE, mime: "application/geo+json" }) } });

  it("el 22 nov (día PET completo en la muestra) suma lo que SENAMHI publicó; umbral bajo → YES, alto → NO", async () => {
    const spec = await open("2026-11-22", "1");
    const real = parseSenamhi(SAMPLE, opts).filter((o) => o.start >= spec.observationStart && o.end <= spec.observationEnd);
    const total = real.reduce((n, o) => n + (o.value ?? 0), 0);
    expect(real).toHaveLength(24); // la muestra cubre el día completo
    const yes = await prepareResolution(ports(new FakeChain(spec.resolveAfter + 60)), ID);
    expect(yes).toMatchObject({ readiness: "ready", action: "resolve" });
    expect(yes.result).toMatchObject({ total, outcome: total > 10 ? "YES" : "NO" });
    expect(yes.manifest!.source.name).toBe("SENAMHI");
    expect(yes.manifest!.notice).toBeNull();
    expect(yes.evidence[0]!.url).toContain("wis.senamhi.gob.pe");
    const chain = new FakeChain(spec.resolveAfter + 60);
    const done = await executeResolution(ports(chain), yes);
    expect(done.action).toBe("resolve");

    db = await migratedDb();
    const high = await open("2026-11-22", "900");
    const no = await prepareResolution(ports(new FakeChain(high.resolveAfter + 60)), ID);
    expect(no.result!.outcome).toBe("NO");
  });

  it("una ventana sin datos (después de la muestra) espera: no se invalida mientras resolveBy esté abierto", async () => {
    const spec = await open("2026-12-02", "1");
    const p = await prepareResolution(ports(new FakeChain(spec.resolveAfter + 3600)), ID);
    expect(p).toMatchObject({ readiness: "pending_data", action: null });
    expect(p.result).toMatchObject({ outcome: "INVALID", invalidKind: "missing" });
  });
});

// HU-12 / HU-44: regla sum/single, parsers con las muestras reales y manifest.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { defaultRainFixture, parseFixture } from "@/domain/oracle/adapters/fixture";
import { parseBcrp, parseBcrpDate, parseBcrpSeries } from "@/domain/oracle/adapters/bcrp";
import { parseSenamhi } from "@/domain/oracle/adapters/senamhi";
import { normalizeFloat, parseScaled } from "@/domain/oracle/decimal";
import { DEMO_NOTICE, sealManifest } from "@/domain/oracle/manifest";
import { evaluateRule, type Observation, type RuleSpec } from "@/domain/oracle/rule";
import { sha256Hex } from "@/lib/hash";

const sample = (...p: string[]) => new Uint8Array(readFileSync(path.resolve(__dirname, "../../fixtures/sources", ...p)));
const H = 3600;

describe("decimales exactos", () => {
  it("parseScaled no usa coma flotante y rechaza más decimales que la escala", () => {
    expect(parseScaled("3.49157142857143", 100_000_000_000_000)).toBe(349_157_142_857_143);
    expect(parseScaled("3.452", 100_000_000_000_000)).toBe(345_200_000_000_000);
    expect(parseScaled("12", 10)).toBe(120);
    expect(() => parseScaled("3.456", 100)).toThrow(/más de 2 decimales/);
    expect(() => parseScaled("n.d.", 100)).toThrow(/inválido/);
    expect(() => parseScaled("-1", 100)).toThrow();
    expect(() => parseScaled("1", 7)).toThrow(/potencia de 10/);
  });

  it("normalizeFloat quita el ruido de SENAMHI pero rechaza precisión real", () => {
    expect(normalizeFloat(0.6000000000000001, 10)).toBe(6);
    expect(normalizeFloat(1.6, 10)).toBe(16);
    expect(normalizeFloat(0, 10)).toBe(0);
    expect(() => normalizeFloat(0.55, 10)).toThrow(/más precisión/);
    expect(() => normalizeFloat(-1, 10)).toThrow();
  });
});

const sum = (over: Partial<RuleSpec> = {}): RuleSpec => ({
  aggregation: "sum",
  thresholdScaled: 250,
  missingPolicy: "partial_yes_else_invalidate",
  observationStart: 0,
  observationEnd: 2 * H,
  ...over,
});
const hourly = (...values: (number | null)[]): Observation[] =>
  values.map((value, i) => ({ start: i * H, end: (i + 1) * H, value }));

describe("regla sum (T17, T35)", () => {
  it("12 + 16 mm = 28 > 25 → YES", () => {
    const r = evaluateRule(sum(), hourly(120, 160));
    expect(r).toMatchObject({ outcome: "YES", total: 280, invalidKind: null });
  });

  it("10 + 15 = 25 no es > 25 → NO (la igualdad es NO)", () => {
    expect(evaluateRule(sum(), hourly(100, 150))).toMatchObject({ outcome: "NO", total: 250 });
  });

  it("faltante con suma parcial ≤ umbral → INVALID, nunca NO", () => {
    const r = evaluateRule(sum(), hourly(100, null));
    expect(r).toMatchObject({ outcome: "INVALID", invalidKind: "missing", total: 100 });
    expect(evaluateRule(sum(), hourly(100))).toMatchObject({ outcome: "INVALID", invalidKind: "missing" });
    expect(evaluateRule(sum(), [])).toMatchObject({ outcome: "INVALID", invalidKind: "missing", total: null });
  });

  it("faltante con suma parcial > umbral → YES (ADR-023)", () => {
    expect(evaluateRule(sum(), hourly(300, null))).toMatchObject({ outcome: "YES", total: 300 });
    expect(evaluateRule(sum(), hourly(300))).toMatchObject({ outcome: "YES" });
  });

  it("con política `invalidate` ni una suma parcial alta resuelve", () => {
    expect(evaluateRule(sum({ missingPolicy: "invalidate" }), hourly(300, null))).toMatchObject({
      outcome: "INVALID",
      invalidKind: "missing",
    });
  });

  it("solape → INVALID; cruzar el borde de la ventana → INVALID; fuera de la ventana se ignora", () => {
    const overlap: Observation[] = [
      { start: 0, end: H, value: 100 },
      { start: 1800, end: 2 * H, value: 100 },
    ];
    expect(evaluateRule(sum(), overlap)).toMatchObject({ outcome: "INVALID", invalidKind: "overlap" });
    const cross: Observation[] = [{ start: -H, end: H, value: 100 }, { start: H, end: 2 * H, value: 100 }];
    expect(evaluateRule(sum(), cross)).toMatchObject({ outcome: "INVALID", invalidKind: "out_of_window" });
    const outside: Observation[] = [...hourly(120, 160), { start: 5 * H, end: 6 * H, value: 999 }];
    expect(evaluateRule(sum(), outside)).toMatchObject({ outcome: "YES", total: 280 });
  });

  it("datos mal formados → INVALID malformed", () => {
    expect(evaluateRule(sum(), [{ start: 10, end: 10, value: 1 }])).toMatchObject({ invalidKind: "malformed" });
    expect(evaluateRule(sum(), [{ start: 0, end: H, value: -1 }])).toMatchObject({ invalidKind: "malformed" });
    expect(evaluateRule(sum(), [{ start: 0, end: H, value: 1.5 }])).toMatchObject({ invalidKind: "malformed" });
  });
});

describe("regla single", () => {
  const spec: RuleSpec = {
    aggregation: "single",
    thresholdScaled: 349_000,
    missingPolicy: "invalidate",
    observationStart: 0,
    observationEnd: 86_400,
  };
  const day = (value: number | null): Observation => ({ start: 0, end: 86_400, value });

  it("> umbral es YES, igualdad es NO, menor es NO", () => {
    expect(evaluateRule(spec, [day(349_001)]).outcome).toBe("YES");
    expect(evaluateRule(spec, [day(349_000)]).outcome).toBe("NO");
    expect(evaluateRule(spec, [day(300_000)]).outcome).toBe("NO");
  });

  it("`n.d.` o ausencia es faltante; dos valores el mismo día invalidan", () => {
    expect(evaluateRule(spec, [day(null)])).toMatchObject({ outcome: "INVALID", invalidKind: "missing" });
    expect(evaluateRule(spec, [])).toMatchObject({ outcome: "INVALID", invalidKind: "missing" });
    expect(evaluateRule(spec, [day(1), day(2)])).toMatchObject({ outcome: "INVALID", invalidKind: "overlap" });
  });
});

describe("adaptador BCRP con la muestra real", () => {
  const bytes = sample("bcrp", "PD04638PD-2026-11-12_2026-11-28.json");
  const base = { scale: 100_000_000_000_000, observationStart: 1, observationEnd: 2 };

  it("la muestra conserva su hash publicado (bytes exactos)", async () => {
    expect(await sha256Hex(bytes)).toBe("1e35bf3a392fdd9a4d0b0125d780f6a914be2f1eb2f351d86bd1ddec523a9b1f");
  });

  it("lee el 25 nov con 14 decimales exactos y el 27 nov como faltante", () => {
    expect(parseBcrp(bytes, { ...base, localDate: "2026-11-25" })).toEqual([{ start: 1, end: 2, value: 349_157_142_857_143 }]);
    expect(parseBcrp(bytes, { ...base, localDate: "2026-11-23" })[0]!.value).toBe(345_200_000_000_000);
    expect(parseBcrp(bytes, { ...base, localDate: "2026-11-27" })).toEqual([{ start: 1, end: 2, value: null }]);
    expect(parseBcrp(bytes, { ...base, localDate: "2026-11-21" })).toEqual([]); // sábado: sin periodo
  });

  it("de punta a punta: umbral 3,485 con el 25 nov → YES; con 3,492 → NO", () => {
    const obs = parseBcrp(bytes, { ...base, localDate: "2026-11-25" });
    const rule = (thresholdScaled: number): RuleSpec => ({
      aggregation: "single",
      thresholdScaled,
      missingPolicy: "invalidate",
      observationStart: 1,
      observationEnd: 2,
    });
    expect(evaluateRule(rule(348_500_000_000_000), obs).outcome).toBe("YES");
    expect(evaluateRule(rule(349_200_000_000_000), obs).outcome).toBe("NO");
    // un faltante nunca es NO
    expect(evaluateRule(rule(1), parseBcrp(bytes, { ...base, localDate: "2026-11-27" })).outcome).toBe("INVALID");
  });

  it("fechas dd.Mmm.yy en español y meses Mmm.yyyy", () => {
    expect(parseBcrpDate("1.Dic.26")).toBe("2026-12-01");
    expect(parseBcrpDate("09.Dic.25")).toBe("2025-12-09");
    expect(parseBcrpDate("Dic.2026")).toBe("2026-12-01");
    expect(parseBcrpDate("Set.2026")).toBe("2026-09-01");
    expect(() => parseBcrpDate("1.Xyz.26")).toThrow();
  });

  it("una serie mensual casa el rótulo Dic.2026 y no el día de la ventana", () => {
    const monthly = new TextEncoder().encode(
      JSON.stringify({
        periods: [
          { name: "Nov.2026", values: ["1.25"] },
          { name: "Dic.2026", values: ["0.61"] },
          { name: "Ene.2027", values: ["n.d."] },
        ],
      }),
    );
    expect(parseBcrp(monthly, { ...base, localDate: "2027-01-01", periodName: "Dic.2026", scale: 100 })).toEqual([
      { start: 1, end: 2, value: 61 },
    ]);
    expect(parseBcrp(monthly, { ...base, localDate: "2027-01-01", periodName: "Ene.2027", scale: 100 })).toEqual([
      { start: 1, end: 2, value: null },
    ]);
    expect(parseBcrpSeries(monthly, 100)).toEqual([
      { date: "2026-11-01", value: 125 },
      { date: "2026-12-01", value: 61 },
      { date: "2027-01-01", value: null },
    ]);
  });

  it("tolera el aviso HTML de PHP que la API a veces añade tras el JSON, y solo ese", () => {
    const withNotice = new Uint8Array(
      Buffer.concat([
        Buffer.from(bytes),
        Buffer.from("<br />\n<font size='1'><table class='xdebug-error xe-notice'><tr><th>Notice: Undefined offset: 1</th></tr></table></font>\n"),
      ]),
    );
    expect(parseBcrp(withNotice, { ...base, localDate: "2026-11-25" })).toEqual(parseBcrp(bytes, { ...base, localDate: "2026-11-25" }));
    expect(parseBcrpSeries(withNotice, base.scale)).toHaveLength(12);
    const trailingJson = new Uint8Array(Buffer.concat([Buffer.from(bytes), Buffer.from('{"periods":[]}')]));
    expect(() => parseBcrp(trailingJson, { ...base, localDate: "2026-11-25" })).toThrow(/inesperados/);
    expect(() => parseBcrp(new TextEncoder().encode('{"periods":['), { ...base, localDate: "2026-11-25" })).toThrow(/incompleto/);
    expect(() => parseBcrp(new TextEncoder().encode("hola"), { ...base, localDate: "2026-11-25" })).toThrow(/objeto JSON/);
  });

  it("una respuesta sin periodos o con forma inesperada falla, no devuelve vacío", () => {
    expect(() => parseBcrp(new TextEncoder().encode("{}"), { ...base, localDate: "2026-11-25" })).toThrow(/periods/);
    expect(() =>
      parseBcrp(new TextEncoder().encode('{"periods":[{"name":"1.Nov.26","values":["1","2"]}]}'), { ...base, localDate: "2026-11-01" }),
    ).toThrow(/forma inesperada/);
  });
});

describe("adaptador SENAMHI con la muestra real", () => {
  const bytes = sample("senamhi", "chulucanas-precip-2026-11-20_2026-11-27.json");
  const opts = { stationId: "0-604-1-08602104", variable: "total_precipitation_or_total_water_equivalent", scale: 10 };

  it("161 intervalos horarios, sin ruido de coma flotante y con las horas faltantes como huecos", () => {
    const obs = parseSenamhi(bytes, opts);
    expect(obs).toHaveLength(161);
    expect(obs[0]).toEqual({ start: Date.parse("2026-11-20T03:00:00Z") / 1000, end: Date.parse("2026-11-20T04:00:00Z") / 1000, value: 16 });
    expect(obs[1]!.value).toBe(6); // 0.6000000000000001
    expect(obs.every((o) => o.end - o.start === 3600)).toBe(true);
    expect(new Set(obs.map((o) => o.start)).size).toBe(161); // sin duplicados
  });

  it("una ventana sobre un hueco real de la muestra no resuelve NO", () => {
    const obs = parseSenamhi(bytes, opts).sort((a, b) => a.start - b.start);
    const gapAt = obs.findIndex((o, i) => i > 0 && o.start > obs[i - 1]!.end);
    expect(gapAt).toBeGreaterThan(0); // la muestra tiene horas sin publicar
    const gap = { start: obs[gapAt - 1]!.end, end: obs[gapAt]!.start };
    const spec: RuleSpec = {
      aggregation: "sum",
      thresholdScaled: 1_000_000, // inalcanzable: la suma parcial no prueba SÍ
      missingPolicy: "partial_yes_else_invalidate",
      observationStart: gap.start - 3600,
      observationEnd: gap.end + 3600,
    };
    const partial = evaluateRule(spec, obs);
    expect(partial).toMatchObject({ outcome: "INVALID", invalidKind: "missing" });
    expect(partial.coveredSeconds).toBeLessThan(partial.windowSeconds);
    // Con la suma parcial por encima del umbral, los faltantes no pueden bajarla: YES (ADR-023).
    if (partial.total !== null && partial.total > 0) {
      expect(evaluateRule({ ...spec, thresholdScaled: partial.total - 1 }, obs).outcome).toBe("YES");
    }
    // Con la suma parcial igual al umbral no hay SÍ y tampoco NO: INVALID.
    expect(evaluateRule({ ...spec, thresholdScaled: partial.total ?? 0 }, obs).outcome).toBe("INVALID");
  });

  it("rechaza otra estación o variable (no mezcla series)", () => {
    expect(parseSenamhi(bytes, { ...opts, stationId: "0-000-0-00000000" })).toEqual([]);
    expect(parseSenamhi(bytes, { ...opts, variable: "otra" })).toEqual([]);
  });
});

describe("fixture DEMO y manifest", () => {
  const questionId = "9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b";

  it("el fixture por defecto suma 28 mm en dos intervalos completos", () => {
    const fixture = defaultRainFixture(questionId, 1000, 1120, ["12.0", "16.0"]);
    const obs = parseFixture(new TextEncoder().encode(JSON.stringify(fixture)), { questionId, scale: 10 });
    expect(obs).toEqual([
      { start: 1000, end: 1060, value: 120 },
      { start: 1060, end: 1120, value: 160 },
    ]);
    expect(() => parseFixture(new TextEncoder().encode(JSON.stringify(fixture)), { questionId: "otra", scale: 10 })).toThrow();
  });

  const manifestInput = (over: Record<string, unknown> = {}) => ({
    schema: "praev.resolution.v1",
    questionId,
    specHash: "ab".repeat(32),
    mode: "DEMO",
    notice: DEMO_NOTICE,
    source: { name: "Fixture praev", url: "urn:praev:fixture:rain-9e8d7c6b", dataset: "Simulación técnica", stationOrSeries: "demo-station" },
    evidence: [{ url: "urn:praev:fixture:rain-9e8d7c6b", sha256: "cd".repeat(32), bytes: 10, retrievedAt: 1000, mime: "application/json" }],
    observations: [{ start: 1000, end: 1060, value: 120 }, { start: 1060, end: 1120, value: 160 }],
    rule: { aggregation: "sum", operator: "gt", thresholdScaled: 250, scale: 10, missingPolicy: "partial_yes_else_invalidate", observationStart: 1000, observationEnd: 1120 },
    result: { outcome: "YES", reason: "suma > umbral", total: 280, coveredSeconds: 120, windowSeconds: 120 },
    resolvedAtLedgerTime: 2000,
    ...over,
  });

  it("el evidence_hash es el SHA-256 de los bytes canónicos y es estable", async () => {
    const a = await sealManifest(manifestInput());
    const b = await sealManifest(manifestInput());
    expect(a.evidenceHash).toBe(b.evidenceHash);
    expect(a.evidenceHash).toBe(await sha256Hex(a.bytes));
    const c = await sealManifest(manifestInput({ result: { outcome: "NO", reason: "x", total: 1, coveredSeconds: 120, windowSeconds: 120 } }));
    expect(c.evidenceHash).not.toBe(a.evidenceHash);
  });

  it("DEMO exige el aviso y LIVE no puede llevarlo", async () => {
    await expect(sealManifest(manifestInput({ notice: null }))).rejects.toThrow(/aviso/);
    await expect(sealManifest(manifestInput({ mode: "LIVE" }))).rejects.toThrow(/LIVE/);
    await expect(sealManifest({ ...manifestInput(), extra: 1 })).rejects.toThrow();
  });
});

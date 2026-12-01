// HU-46: ancla histórica anchor.v1 para fx_daily.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { parseBcrpDate } from "@/domain/oracle/adapters/bcrp";
import { parseScaled } from "@/domain/oracle/decimal";
import { ANCHOR_CONTROL_BPS, anchorFxDaily, businessDaysBetween, type SeriesPoint } from "@/domain/questions/anchor";

const SCALE = 100_000_000_000_000;

/** Serie ascendente con valores en la escala (paso fijo por día hábil). */
function series(n: number, step: number, start = 1_000_000): SeriesPoint[] {
  const out: SeriesPoint[] = [];
  const d = new Date(Date.UTC(2025, 0, 6)); // lunes
  for (let i = 0; out.length < n; i++) {
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) out.push({ date: d.toISOString().slice(0, 10), value: start + step * out.length });
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** Fecha `n` días hábiles después de `date`. */
function after(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  for (let left = n; left > 0; ) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) left -= 1;
  }
  return d.toISOString().slice(0, 10);
}

describe("días hábiles", () => {
  it("cuenta lun–vie después de la fecha base, sin contarla", () => {
    expect(businessDaysBetween("2026-11-27", "2026-12-02")).toBe(3); // 30 nov, 1 y 2 dic
    expect(businessDaysBetween("2026-11-27", "2026-11-30")).toBe(1);
    expect(businessDaysBetween("2026-11-27", "2026-11-29")).toBe(0);
    expect(() => businessDaysBetween("x", "2026-11-29")).toThrow();
  });
});

describe("anchor.v1", () => {
  it("una serie que siempre sube: umbral por debajo de la tendencia → ancla máxima", () => {
    const s = series(260, 100);
    const last = s.at(-1)!.value!;
    const a = anchorFxDaily({ series: s, thresholdScaled: last - 1_000_000, observedDate: after(s.at(-1)!.date, 3) });
    expect(a.method).toBe("anchor.v1");
    expect(a.probabilityBps).toBe(10_000);
    expect(a.sampleSize).toBeGreaterThanOrEqual(30);
  });

  it("una serie que siempre sube: exigir una subida mayor a la posible → 0", () => {
    const s = series(260, 100);
    const a = anchorFxDaily({ series: s, thresholdScaled: s.at(-1)!.value! + 10_000_000, observedDate: after(s.at(-1)!.date, 2) });
    expect(a.probabilityBps).toBe(0);
  });

  it("solo usa los últimos 250 valores y el horizonte son los días hábiles hasta la fecha", () => {
    const s = series(400, 100);
    const a = anchorFxDaily({ series: s, thresholdScaled: s.at(-1)!.value!, observedDate: after(s.at(-1)!.date, 5) });
    expect(a.horizon).toBe(5);
    expect(a.sampleSize).toBe(250 - 5);
    expect(a.base).toEqual({ date: s.at(-1)!.date, value: s.at(-1)!.value });
  });

  it("los `n.d.` no cuentan como días publicados", () => {
    const s = series(260, 100);
    const withGaps: SeriesPoint[] = [...s, { date: "2027-01-02", value: null }];
    const a = anchorFxDaily({ series: withGaps, thresholdScaled: 0, observedDate: after(s.at(-1)!.date, 3) });
    expect(a.base!.date).toBe(s.at(-1)!.date);
  });

  it("con menos de 30 pares usa el control de 5000 bps etiquetado, nunca un número frágil", () => {
    const a = anchorFxDaily({ series: series(20, 100), thresholdScaled: 1, observedDate: "2026-12-30" });
    expect(a).toMatchObject({ method: "control", probabilityBps: ANCHOR_CONTROL_BPS });
    expect(anchorFxDaily({ series: [], thresholdScaled: 1, observedDate: "2026-12-30" })).toMatchObject({
      method: "control",
      sampleSize: 0,
      base: null,
    });
  });

  it("con la muestra real de BCRP (11 días) es control, no ancla", () => {
    const text = readFileSync(path.resolve(__dirname, "../../fixtures/sources/bcrp/PD04638PD-2026-11-12_2026-11-28.json"), "utf8");
    const periods = (JSON.parse(text) as { periods: { name: string; values: string[] }[] }).periods;
    const s: SeriesPoint[] = periods.map((p) => ({
      date: parseBcrpDate(p.name),
      value: p.values[0] === "n.d." ? null : parseScaled(p.values[0]!, SCALE),
    }));
    const a = anchorFxDaily({ series: s, thresholdScaled: 348_500_000_000_000, observedDate: "2026-12-02" });
    expect(a.method).toBe("control");
    expect(a.base).toEqual({ date: "2026-11-26", value: 347_757_142_857_143 });
    expect(a.horizon).toBe(4);
  });
});

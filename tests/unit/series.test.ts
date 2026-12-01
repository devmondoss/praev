import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { fxDailySpec } from "@/domain/questions/templates/fx-daily";
import { fxSeries, plot, rainSeries } from "@/lib/series";

import { CURATOR, PET, RESOLVER } from "../helpers/specs";
import { precipitationSpec } from "@/domain/questions/templates/precipitation";

const read = (...p: string[]) => new Uint8Array(readFileSync(path.resolve(__dirname, "../../fixtures/sources", ...p)));
const BCRP = read("bcrp", "PD04638PD-2026-11-12_2026-11-28.json");
const SENAMHI = read("senamhi", "chulucanas-precip-2026-11-20_2026-11-27.json");

describe("serie de tipo de cambio", () => {
  const spec = fxDailySpec({ id: "3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c", date: "2026-12-02", threshold: "3.465", country: "PE", mode: "LIVE", curator: CURATOR, resolver: RESOLVER });

  it("grafica solo los valores publicados (sin los `n.d.`), en orden y con el umbral", () => {
    const s = fxSeries(BCRP, spec)!;
    expect(s.kind).toBe("line");
    expect(s.points).toHaveLength(11); // 12 periodos, el 27 nov es n.d.
    expect(s.points[0]).toEqual({ label: "12/11", value: 340_585_714_285_714 });
    expect(s.points.at(-1)).toEqual({ label: "26/11", value: 347_757_142_857_143 });
    expect(s.threshold).toBe(346_500_000_000_000);
    expect(fxSeries(new TextEncoder().encode('{"periods":[{"name":"1.Nov.26","values":["3.4"]}]}'), spec)).toBeNull(); // un punto no es una serie
  });
});

describe("serie de lluvia", () => {
  const spec = precipitationSpec({ id: "5c1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c", mode: "LIVE", thresholdMm: "1", closesAt: PET("2026-12-02T00:00:00"), observationStart: PET("2026-12-02T00:00:00"), observationEnd: PET("2026-12-03T00:00:00"), curator: CURATOR, resolver: RESOLVER });

  it("suma por día de Lima y solo grafica los días con las 24 horas publicadas", () => {
    const s = rainSeries([SENAMHI], spec)!;
    expect(s.kind).toBe("bars");
    expect(s.points.length).toBeGreaterThanOrEqual(2);
    expect(s.points.every((p) => /^\d{2}\/\d{2}$/.test(p.label))).toBe(true);
    expect(s.threshold).toBe(10);
    // 22 nov (día de Lima completo en la muestra): suma real de sus 24 horas.
    const nov22 = s.points.find((p) => p.label === "22/11");
    expect(nov22?.value).toBeGreaterThan(0);
  });

  it("sin datos o de otra estación no hay gráfico", () => {
    expect(rainSeries([], spec)).toBeNull();
    expect(rainSeries([new TextEncoder().encode('{"features":[]}')], spec)).toBeNull();
  });
});

describe("plot", () => {
  it("el umbral y los puntos caen dentro del viewBox y la escala es coherente", () => {
    const g = plot({ kind: "line", title: "t", unit: "u", scale: 10, threshold: 50, points: [{ label: "a", value: 10 }, { label: "b", value: 90 }] });
    for (const p of g.points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(g.width);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(g.height);
    }
    expect(g.points[1]!.y).toBeLessThan(g.points[0]!.y); // un valor mayor se dibuja más arriba
    expect(g.thresholdY).toBeGreaterThan(g.points[1]!.y);
    expect(g.thresholdY).toBeLessThan(g.points[0]!.y);
    const bars = plot({ kind: "bars", title: "t", unit: "mm", scale: 10, threshold: 10, points: [{ label: "a", value: 0 }, { label: "b", value: 50 }] });
    expect(bars.baseY).toBeGreaterThan(bars.points[1]!.y); // la barra sube desde la base 0
  });

  it("una serie plana no divide por cero", () => {
    const g = plot({ kind: "line", title: "t", unit: "u", scale: 1, threshold: 5, points: [{ label: "a", value: 5 }, { label: "b", value: 5 }] });
    expect(Number.isFinite(g.thresholdY)).toBe(true);
    expect(g.path).not.toMatch(/NaN/);
  });
});

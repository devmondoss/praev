import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { bcrpQuery } from "@/domain/oracle/adapters/bcrp";
import { selectSpecs } from "@/domain/questions/catalog";
import { parseQuestionSpec } from "@/domain/questions/spec";
import { ALLOWED_HOSTS, fetcherFor, liveAdapter } from "@/server/oracle/fetchers";

const FILE = path.resolve(__dirname, "../../data/questions/catalogo-2026-12.json");
const raw = JSON.parse(readFileSync(FILE, "utf8")) as unknown[];

describe("catálogo 2026-12", () => {
  const specs = raw.map((row) => parseQuestionSpec(row));

  it("valida las 123 specs", () => {
    expect(raw).toHaveLength(123);
    expect(specs).toHaveLength(123);
    expect(new Set(specs.map((spec) => spec.id)).size).toBe(123);
  });

  it("61 se resuelven con BCRP, 11 con SENAMHI y 51 quedan al operador", () => {
    const routes = { bcrp: 0, senamhi: 0, manual: 0 };
    for (const spec of specs) routes[liveAdapter(spec) ?? "manual"] += 1;
    expect(routes).toEqual({ bcrp: 61, senamhi: 11, manual: 51 });
  });

  it("cada host de las fuentes está en la lista permitida", () => {
    for (const spec of specs) {
      const host = new URL(spec.source.url).hostname;
      expect(ALLOWED_HOSTS.has(host), host).toBe(true);
    }
  });

  it("el tipo de cambio pide el día y la serie mensual pide el mes del rótulo", () => {
    const fx = specs.find((spec) => spec.subcategory === "fx_daily")!;
    const daily = bcrpQuery(fx);
    expect(daily.periodName).toBeNull();
    expect(daily.url).toBe(`${fx.source.url.replace(/\/$/, "")}/${daily.localDate}/${daily.localDate}`);

    const inflation = specs.find((spec) => spec.source.stationOrSeries === "PN01271PM · Dic.2026")!;
    expect(bcrpQuery(inflation)).toMatchObject({
      periodName: "Dic.2026",
      url: "https://estadisticas.bcrp.gob.pe/estadisticas/series/api/PN01271PM/json/2026-12-01/2026-12-31",
    });
    expect(
      bcrpQuery({
        source: { url: "https://estadisticas.bcrp.gob.pe/estadisticas/series/api/PN01271PM/json", stationOrSeries: "PN01271PM · Feb.2028" },
        observationStart: 0,
        timezone: "America/Lima",
      }).url,
    ).toBe("https://estadisticas.bcrp.gob.pe/estadisticas/series/api/PN01271PM/json/2028-02-01/2028-02-29");
  });

  it("el fetcher de una serie mensual usa el mes y el de una fuente sin adaptador falla", async () => {
    const inflation = specs.find((spec) => spec.source.stationOrSeries === "PN01271PM · Dic.2026")!;
    let requested = "";
    const fetched = await fetcherFor(inflation)(inflation, {
      now: () => 1,
      fetchBytes: async (url) => {
        requested = url;
        return {
          bytes: new TextEncoder().encode(JSON.stringify({ periods: [{ name: "Dic.2026", values: ["0.61"] }] })),
          mime: "application/json",
        };
      },
    });
    expect(requested).toContain("/2026-12-01/2026-12-31");
    expect(fetched.observations).toEqual([
      { start: inflation.observationStart, end: inflation.observationEnd, value: 610_000_000_000_000 },
    ]);

    const manual = specs.find((spec) => liveAdapter(spec) === null)!;
    expect(() => fetcherFor(manual)).toThrow(/sin adaptador/);
  });

  it("una estación del catálogo que no es Chulucanas tiene adaptador SENAMHI", () => {
    const rain = specs.find((spec) => spec.source.stationOrSeries.startsWith("0-604-1-09601402"))!;
    expect(liveAdapter(rain)).toBe("senamhi");
    expect(() => fetcherFor(rain)).not.toThrow();
  });

  it("--only y --limit eligen sin escribir", () => {
    const rows = specs.map((spec) => ({ id: spec.id }));
    expect(selectSpecs(rows, { limit: 2 })).toHaveLength(2);
    expect(selectSpecs(rows, { only: [rows[4]!.id, rows[1]!.id] }).map((row) => row.id)).toEqual([rows[1]!.id, rows[4]!.id]);
    expect(() => selectSpecs(rows, { only: ["00000000-0000-4000-8000-000000000000"] })).toThrow(/no está en el catálogo/);
    expect(() => selectSpecs(rows, { limit: 0 })).toThrow(/--limit/);
  });
});

import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { CATEGORY_IDS, enabledAggregation, enabledAggregations, isCategoryEnabled } from "@/domain/questions/categories";
import {
  QuestionSpecError,
  hashQuestionSpec,
  isCountryCode,
  isIanaTimeZone,
  parseQuestionSpec,
} from "@/domain/questions/spec";
import { canonicalString } from "@/lib/hash";

import { CURATOR, fx, rain } from "../helpers/specs";

const rejects = (spec: unknown, path: string) => {
  try {
    parseQuestionSpec(spec);
  } catch (error) {
    expect(error).toBeInstanceOf(QuestionSpecError);
    const paths = (error as QuestionSpecError).issues.map((i) => i.path.join("."));
    expect(paths).toContain(path);
    return;
  }
  throw new Error(`se esperaba rechazo en ${path}`);
};

describe("QuestionSpec v2 válida", () => {
  it("acepta las plantillas fx_daily y precipitation", () => {
    expect(parseQuestionSpec(fx()).subcategory).toBe("fx_daily");
    expect(parseQuestionSpec(rain()).aggregation).toBe("sum");
  });

  it("specHash es SHA256 de los bytes canónicos y no depende del orden de claves", async () => {
    const { bytes, specHash } = await hashQuestionSpec(fx());
    expect(specHash).toBe(createHash("sha256").update(bytes).digest("hex"));
    expect(new TextDecoder().decode(bytes)).toBe(canonicalString(fx()));
    const reordered = Object.fromEntries(Object.entries(fx()).reverse());
    expect((await hashQuestionSpec(reordered)).specHash).toBe(specHash);
    expect((await hashQuestionSpec({ ...fx(), thresholdScaled: 350_001 })).specHash).not.toBe(specHash);
  });
});

describe("QuestionSpec v2 rechazada (HU-07)", () => {
  it("tiempos desordenados", () => {
    const s = fx();
    rejects({ ...s, closesAt: s.observationStart + 1 }, "closesAt");
    rejects({ ...s, observationEnd: s.observationStart }, "observationEnd");
    rejects({ ...s, resolveAfter: s.observationEnd - 1 }, "resolveAfter");
    rejects({ ...s, resolveBy: s.resolveAfter }, "resolveBy");
    // Los bordes permitidos: closesAt = observationStart y resolveAfter = observationEnd.
    expect(() => parseQuestionSpec({ ...s, closesAt: s.observationStart })).not.toThrow();
  });

  it("operador distinto de gt y números no enteros", () => {
    rejects({ ...fx(), operator: "gte" }, "operator");
    rejects({ ...fx(), thresholdScaled: 3.5 }, "thresholdScaled");
    rejects({ ...fx(), scale: 0 }, "scale");
    rejects({ ...fx(), closesAt: 1.5 }, "closesAt");
    rejects({ ...fx(), referenceThresholdBps: 10_001 }, "referenceThresholdBps");
  });

  it("fuente vacía o que no corresponde al modo", () => {
    rejects({ ...fx(), source: { ...fx().source, name: "" } }, "source.name");
    rejects({ ...fx(), source: { ...fx().source, stationOrSeries: "  " } }, "source.stationOrSeries");
    rejects({ ...fx(), source: { ...fx().source, url: "http://estadisticas.bcrp.gob.pe" } }, "source.url");
    rejects({ ...fx(), source: { ...fx().source, url: "urn:praev:fixture:x" } }, "source.url");
    rejects({ ...rain(), source: { ...rain().source, url: "https://example.org/demo" } }, "source.url");
  });

  it("resolver igual al curator y direcciones inválidas", () => {
    rejects({ ...fx(), resolver: CURATOR }, "resolver");
    rejects({ ...fx(), requester: "GABC" }, "requester");
  });

  it("relevancia sin justificación y admisión incompleta", () => {
    rejects({ ...fx(), relevanceReason: "" }, "relevanceReason");
    rejects({ ...fx(), relevance: "viral" }, "relevance");
    rejects({ ...fx(), beneficiaries: [] }, "beneficiaries");
    rejects({ ...fx(), decisionContext: "" }, "decisionContext");
    rejects({ ...fx(), humanImpact: "", economicImpact: "" }, "humanImpact");
  });

  it("categoría o subcategoría no habilitada", () => {
    rejects({ ...fx(), category: "health", subcategory: "alerts" }, "subcategory");
    rejects({ ...fx(), category: "sports" }, "category");
    rejects({ ...fx(), category: "climate_environment", subcategory: "temperature" }, "subcategory");
    rejects({ ...fx(), subcategory: "precipitation" }, "subcategory");
    rejects({ ...fx(), aggregation: "sum", missingPolicy: "invalidate" }, "aggregation");
  });

  it("país que no es ISO 3166-1 alfa-2", () => {
    rejects({ ...fx(), country: "PER" }, "country");
    rejects({ ...fx(), country: "pe" }, "country");
    rejects({ ...fx(), country: "ZZ" }, "country");
    rejects({ ...fx(), country: "UK" }, "country");
    expect(parseQuestionSpec({ ...fx(), country: "XX" }).country).toBe("XX");
  });

  it("single con missingPolicy distinta de invalidate", () => {
    rejects({ ...fx(), missingPolicy: "partial_yes_else_invalidate" }, "missingPolicy");
    rejects({ ...rain(), thresholdScaled: -1 }, "thresholdScaled");
  });

  it("ID, zona horaria y campos desconocidos", () => {
    rejects({ ...fx(), id: "3A1F6C2E-7B4D-4E8A-9C10-2D3E4F5A6B7C" }, "id");
    rejects({ ...fx(), timezone: "Lima" }, "timezone");
    rejects({ ...fx(), sponsor: "x" }, "");
    rejects({ ...fx(), schema: "praev.question.v1" }, "schema");
  });
});

describe("catálogo de categorías", () => {
  it("admite las macros del catálogo y deja apagado el resto del mapa", () => {
    for (const id of CATEGORY_IDS) expect(isCategoryEnabled(id), id).toBe(true);
    expect(isCategoryEnabled("__proto__")).toBe(false);
    expect(enabledAggregation("economy_finance", "fx_daily")).toBe("single");
    expect(enabledAggregation("economy_finance", "policy_rate")).toBe("single");
    expect(enabledAggregation("climate_environment", "precipitation")).toBe("sum");
    expect(enabledAggregation("natural_hazards", "earthquakes")).toBe("sum");
    expect(enabledAggregation("logistics_trade", "air_traffic")).toBe("sum");
    expect(enabledAggregations("tech_networks", "stellar_network")).toEqual(["single", "sum"]);
    expect(enabledAggregation("tech_networks", "stellar_network")).toBeNull();
    for (const [category, subcategory] of [
      ["climate_environment", "temperature"],
      ["health", "alerts"],
      ["natural_hazards", "volcanic"],
      ["tech_networks", "connectivity"],
      ["agri_food", "harvest"],
      ["fisheries", "landings"],
      ["logistics_trade", "port_status"],
    ] as const) {
      expect(enabledAggregation(category, subcategory), subcategory).toBeNull();
    }
    expect(enabledAggregation("economy_finance", "toString")).toBeNull();
  });

  it("valida países y zonas horarias", () => {
    for (const code of ["PE", "BR", "CO", "AR", "US"]) expect(isCountryCode(code)).toBe(true);
    for (const tz of ["America/Lima", "America/Bogota", "UTC"]) expect(isIanaTimeZone(tz)).toBe(true);
    for (const tz of ["EST", "America/Nowhere", ""]) expect(isIanaTimeZone(tz)).toBe(false);
  });
});

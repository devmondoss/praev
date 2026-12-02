import { describe, expect, it } from "vitest";

import { bpsToPercent, buildThesis, completeness, FORM_STEPS, type FormValues, nextSeq, percentToBps, stepMissing, stepReachable } from "@/lib/thesis-form";

const ctx = {
  questionId: "3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c",
  forecaster: "GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK",
  seq: 1,
  informationCutoff: 1_795_000_000,
  salt: "ab".repeat(32),
};
const values = (over: Partial<FormValues> = {}): FormValues => ({
  probability: "65",
  anchor: "31,6",
  factors: [{ label: "Presión compradora", direction: "up" }, { label: "", direction: "down" }],
  evidence: ["", "https://www.bcrp.gob.pe/"],
  changeMyMind: "Si el BCRP interviene",
  note: "",
  ...over,
});

describe("percentToBps", () => {
  it("acepta coma o punto y un decimal, y rechaza todo lo ambiguo", () => {
    expect(percentToBps("65")).toBe(6500);
    expect(percentToBps("65,5")).toBe(6550);
    expect(percentToBps("65.5")).toBe(6550);
    expect(percentToBps("0")).toBe(0);
    expect(percentToBps("100")).toBe(10_000);
    for (const bad of ["", "abc", "65,55", "101", "100,1", "-5", "6 5", "1e2", "0x10", "65%", ",5"]) expect(percentToBps(bad), bad).toBeNull();
  });

  it("ida y vuelta con bpsToPercent", () => {
    for (const bps of [0, 10, 3150, 6500, 6550, 9990, 10_000]) expect(percentToBps(bpsToPercent(bps))).toBe(bps);
    expect(bpsToPercent(6500)).toBe("65");
    expect(bpsToPercent(6550)).toBe("65,5");
  });
});

describe("buildThesis", () => {
  it("arma una tesis humana válida, sin filas vacías y con el ancla opcional", () => {
    const r = buildThesis(values(), ctx);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.thesis).toMatchObject({ kind: "human", probabilityBps: 6500, anchorBps: 3160, seq: 1, agent: null });
    expect(r.thesis.factors).toEqual([{ label: "Presión compradora", direction: "up" }]);
    expect(r.thesis.evidence).toEqual([{ kind: "url", ref: "https://www.bcrp.gob.pe/" }]);
    const noAnchor = buildThesis(values({ anchor: "" }), ctx);
    expect(noAnchor.ok && noAnchor.thesis.anchorBps).toBeNull();
  });

  it("devuelve errores por campo en español, sin lanzar", () => {
    const bad = buildThesis(values({ probability: "abc", anchor: "x" }), ctx);
    expect(bad).toMatchObject({ ok: false });
    expect(!bad.ok && bad.errors.join(" ")).toMatch(/probabilidad[\s\S]*ancla/);
    const tooMany = buildThesis(values({ factors: Array.from({ length: 4 }, (_, i) => ({ label: `f${i}`, direction: "up" as const })) }), ctx);
    expect(!tooMany.ok && tooMany.errors[0]).toMatch(/Máximo 3/);
    const http = buildThesis(values({ evidence: ["http://inseguro.test"] }), ctx);
    expect(http.ok).toBe(false);
  });
});

describe("completeness y nextSeq", () => {
  it("cuenta lo que falta", () => {
    expect(completeness(values())).toEqual({ done: 3, total: 3, missing: [] });
    expect(completeness(values({ probability: "", factors: [], changeMyMind: " " }))).toEqual({
      done: 0,
      total: 3,
      missing: ["probabilidad", "un factor", "qué te haría cambiar de opinión"],
    });
  });

  it("la siguiente versión es la mayor de ese maker más uno", () => {
    const items = [{ address: "A", seq: 1 }, { address: "A", seq: 2 }, { address: "B", seq: 5 }];
    expect(nextSeq(items, "A")).toBe(3);
    expect(nextSeq(items, "C")).toBe(1);
    expect(nextSeq([], "A")).toBe(1);
  });
});

describe("fases del formulario", () => {
  it("son tres y la última no pide nada propio", () => {
    expect(FORM_STEPS).toHaveLength(3);
    expect(stepMissing(2, values({ probability: "", factors: [] }))).toEqual([]);
  });

  it("la fase 1 pide una probabilidad válida y la 2, un factor y el cambio de opinión", () => {
    expect(stepMissing(0, values())).toEqual([]);
    expect(stepMissing(0, values({ probability: "abc" }))).toHaveLength(1);
    expect(stepMissing(0, values({ probability: "101" }))).toHaveLength(1);
    expect(stepMissing(1, values())).toEqual([]);
    expect(stepMissing(1, values({ factors: [{ label: "  ", direction: "up" }], changeMyMind: "" }))).toEqual([
      "un factor",
      "qué te haría cambiar de opinión",
    ]);
  });

  it("una fase solo es accesible si las anteriores están completas", () => {
    expect(stepReachable(0, values({ probability: "" }))).toBe(true);
    expect(stepReachable(1, values({ probability: "" }))).toBe(false);
    expect(stepReachable(2, values({ changeMyMind: "" }))).toBe(false);
    expect(stepReachable(2, values())).toBe(true);
  });
});

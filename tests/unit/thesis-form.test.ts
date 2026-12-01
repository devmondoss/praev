import { describe, expect, it } from "vitest";

import { bpsToPercent, buildThesis, completeness, type FormValues, nextSeq, percentToBps } from "@/lib/thesis-form";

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

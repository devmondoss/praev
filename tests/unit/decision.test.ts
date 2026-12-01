import { describe, expect, it } from "vitest";

import { evaluate, formatCents, parseCents, thresholdPercent } from "@/domain/decision/threshold";
import { createDecisionRegister, DECISIONS_KEY, type DecisionSnapshot, MAX_SNAPSHOTS, reviewDecision } from "@/lib/decision-register";

const cents = (t: string) => {
  const r = parseCents(t);
  if (!r.ok) throw new Error(r.reason);
  return r.cents;
};

describe("parseCents", () => {
  it("monto en centavos exactos, con coma o punto, y límites", () => {
    expect(cents("11000")).toBe(1_100_000n);
    expect(cents("11 000,50")).toBe(1_100_050n);
    expect(cents("0.5")).toBe(50n);
    expect(cents("0")).toBe(0n);
    for (const bad of ["", "-1", "1,234", "abc", "1e3", "99999999999999"]) expect(parseCents(bad).ok, bad).toBe(false);
    expect(parseCents("10000000000").ok).toBe(true); // 1e10 USD = 1e12 centavos
    expect(parseCents("10000000000,01").ok).toBe(false);
  });
});

describe("umbral p* = C/L (HU-11)", () => {
  it("ejemplo del documento: C=11000, L=20000 → 55 %; p=65 % → pérdida esperada 13000", () => {
    const v = evaluate(6500, cents("11000"), cents("20000"));
    expect(v).toMatchObject({ kind: "review", thresholdBps: 5500, thresholdPercent: "55,00" });
    expect(v.kind !== "na" && formatCents(v.expectedLossCents)).toBe("13.000,00");
  });

  it("compara exactamente: debajo espera, encima revisa, igual es indiferencia", () => {
    expect(evaluate(5499, 11_000n, 20_000n).kind).toBe("wait");
    expect(evaluate(5500, 11_000n, 20_000n).kind).toBe("indifferent");
    expect(evaluate(5501, 11_000n, 20_000n).kind).toBe("review");
  });

  it("casos borde: L = 0 es N/D; C > L supera el 100 %; C = 0 siempre revisa si p > 0; sin p no hay cálculo", () => {
    expect(evaluate(5000, 100n, 0n)).toMatchObject({ kind: "na" });
    const over = evaluate(10_000, 30_000n, 20_000n);
    expect(over).toMatchObject({ kind: "wait", thresholdBps: 15_000, thresholdPercent: "150,00" });
    expect(evaluate(1, 0n, 20_000n).kind).toBe("review");
    expect(evaluate(0, 0n, 20_000n).kind).toBe("indifferent");
    expect(evaluate(null, 1n, 2n)).toMatchObject({ kind: "na" });
    expect(evaluate(10_001, 1n, 2n).kind).toBe("na");
  });

  it("sin coma flotante: productos cruzados exactos con montos de 1e12 centavos", () => {
    const big = 1_000_000_000_000n;
    expect(evaluate(5000, big / 2n, big).kind).toBe("indifferent");
    expect(evaluate(5000, big / 2n + 1n, big).kind).toBe("wait");
    expect(thresholdPercent(1n, 3n)).toBe("33,33");
    expect(thresholdPercent(2n, 3n)).toBe("66,66"); // truncado, no redondeado
  });
});

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  };
}
const snap = (n: number, over: Partial<DecisionSnapshot> = {}): DecisionSnapshot => ({
  schemaVersion: 1,
  id: `d${n}`,
  questionId: "q1",
  mode: "DEMO",
  capturedAtClient: n,
  probabilityBps: 6500,
  probabilitySource: "consensus",
  thresholdInputs: { mitigationCostCents: "1100000", avoidableLossCents: "2000000", currency: "USD" },
  action: "review",
  rationale: "revisar el contrato",
  deadline: 99,
  disclaimer: "x",
  ...over,
});

describe("Decision Register local (HU-36)", () => {
  it("recarga conserva los snapshots; no reescribe lo guardado aunque cambie la probabilidad", () => {
    const storage = memoryStorage();
    createDecisionRegister(storage).add(snap(1));
    const reloaded = createDecisionRegister(storage); // otra «recarga»
    expect(reloaded.list()).toHaveLength(1);
    expect(reloaded.list()[0]!.probabilityBps).toBe(6500);
    reloaded.add(snap(2, { probabilityBps: 9000 }));
    expect(reloaded.list().map((s) => s.probabilityBps)).toEqual([6500, 9000]);
    // Mutar lo leído no reescribe lo guardado.
    (reloaded.list()[0] as { probabilityBps: number }).probabilityBps = 1;
    expect(createDecisionRegister(storage).list()[0]!.probabilityBps).toBe(6500);
  });

  it("máximo 50: descarta el más antiguo; filtra por pregunta; borrado explícito", () => {
    const r = createDecisionRegister(memoryStorage());
    for (let i = 1; i <= MAX_SNAPSHOTS + 5; i++) r.add(snap(i, { questionId: i % 2 ? "q1" : "q2" }));
    expect(r.list()).toHaveLength(MAX_SNAPSHOTS);
    expect(r.list()[0]!.id).toBe("d6");
    expect(r.list("q2").every((s) => s.questionId === "q2")).toBe(true);
    r.clear();
    expect(r.list()).toEqual([]);
  });

  it("export JSON válido con el descargo; datos corruptos o con otra forma se ignoran; sin almacenamiento usa memoria", () => {
    const storage = memoryStorage();
    const r = createDecisionRegister(storage);
    r.add(snap(1));
    const exported = JSON.parse(r.export()) as { export: string; snapshots: unknown[]; disclaimer: string };
    expect(exported).toMatchObject({ export: "praev.decisions.v1" });
    expect(exported.snapshots).toHaveLength(1);
    expect(exported.disclaimer).toMatch(/no es una instrucción/);
    storage.data.set(DECISIONS_KEY, "{no es json");
    expect(createDecisionRegister(storage).list()).toEqual([]);
    storage.data.set(DECISIONS_KEY, JSON.stringify([{ otra: "forma" }, snap(3)]));
    expect(createDecisionRegister(storage).list().map((s) => s.id)).toEqual(["d3"]);
    const mem = createDecisionRegister(null);
    mem.add(snap(1));
    expect(mem.list()).toHaveLength(1);
  });
});

describe("revisión al resolverse", () => {
  it("probabilidad al decidir, acción, resultado y Brier; sin resultado operativo medido", () => {
    expect(reviewDecision(snap(1), "YES")).toMatchObject({ probabilityAtDecision: 6500, chosenAction: "review", outcome: "YES" });
    expect(reviewDecision(snap(1), "YES").brier).toBeCloseTo(0.1225, 10);
    expect(reviewDecision(snap(1), "NO").brier).toBeCloseTo(0.4225, 10);
    expect(reviewDecision(snap(1), "INVALID").brier).toBeNull();
    expect(reviewDecision(snap(1), null).brier).toBeNull();
    expect(reviewDecision(snap(1), "NO").note).toMatch(/no medido/);
  });
});

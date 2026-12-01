import { describe, expect, it } from "vitest";

import { buildProposal, enabledCategoryIds, enabledSubcategories, type ProposalValues } from "@/lib/proposal-form";

const NOW = 1_795_000_000;
const WALLET = "GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK";
const values = (over: Partial<ProposalValues> = {}): ProposalValues => ({
  category: "economy_finance",
  subcategory: "fx_daily",
  country: "pe",
  region: "",
  question: "¿El dólar del BCRP superará 3,500 el 10 dic?",
  decisionContext: "Decidir si compro dólares antes del pago.",
  beneficiary: "Importadores",
  sourceSuggestion: "BCRP PD04638PD",
  referencePercent: "55",
  decideBy: "2030-01-10",
  ...over,
});

describe("buildProposal", () => {
  it("arma la propuesta: país en mayúsculas, umbral en bps y fecha límite en hora de Lima", () => {
    const r = buildProposal(values(), WALLET, NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.proposal).toMatchObject({ country: "PE", referenceThresholdBps: 5500, region: null, createdAt: NOW, requester: WALLET });
    expect(r.proposal.decideBy).toBe(Date.parse("2030-01-10T23:59:59-05:00") / 1000);
    expect(buildProposal(values({ referencePercent: "" }), WALLET, NOW)).toMatchObject({ ok: true, proposal: { referenceThresholdBps: null } });
  });

  it("devuelve errores claros sin lanzar: monto en el texto, porcentaje inválido, fecha pasada, sin categoría", () => {
    const money = buildProposal(values({ decisionContext: "Pierdo US$ 20000 si sube" }), WALLET, NOW);
    expect(!money.ok && money.errors.join(" ")).toMatch(/montos/);
    expect(buildProposal(values({ referencePercent: "55 %" }), WALLET, NOW)).toMatchObject({ ok: false });
    const past = buildProposal(values({ decideBy: "2020-01-01" }), WALLET, NOW);
    expect(!past.ok && past.errors[0]).toMatch(/futura/);
    expect(buildProposal(values({ decideBy: "10/01/2030" }), WALLET, NOW)).toMatchObject({ ok: false });
    const none = buildProposal(values({ category: "" }), WALLET, NOW);
    expect(!none.ok && none.errors[0]).toMatch(/categoría/);
  });

  it("solo ofrece categorías y subcategorías con fuente habilitada", () => {
    expect(enabledCategoryIds().sort()).toEqual(["climate_environment", "economy_finance"]);
    expect(enabledSubcategories("economy_finance").map((s) => s.id).sort()).toEqual(["fx_daily", "inflation_monthly"]);
    expect(enabledSubcategories("climate_environment").map((s) => s.id)).toEqual(["precipitation"]);
  });
});

import { describe, expect, it } from "vitest";

import { ANCHOR_METHOD_LABEL, describeRule, formatBpsPercent, formatScaled, receiptFileName, shortAddress } from "@/lib/question-view";

import { fx, rain } from "../helpers/specs";

describe("formatScaled", () => {
  it("convierte la escala sin coma flotante y recorta ceros", () => {
    expect(formatScaled(346_500_000_000_000, 100_000_000_000_000)).toBe("3,465");
    expect(formatScaled(350_000, 100_000)).toBe("3,5");
    expect(formatScaled(250, 10)).toBe("25");
    expect(formatScaled(255, 10)).toBe("25,5");
    expect(formatScaled(5, 10)).toBe("0,5");
    expect(formatScaled(163_050, 100)).toBe("1630,5");
    expect(formatScaled(0, 10)).toBe("0");
    expect(() => formatScaled(1, 7)).toThrow();
  });
});

describe("describeRule", () => {
  it("la regla single dice que la igualdad es NO y que lo faltante invalida", () => {
    const text = describeRule(fx()).join(" ");
    expect(text).toContain("estrictamente mayor");
    expect(text).toContain("igualdad es NO");
    expect(text).toContain("nunca se cuenta como NO");
    expect(text).toContain("BCRP");
  });

  it("la regla sum explica la suma parcial y DEMO avisa que es simulación", () => {
    const text = describeRule(rain()).join(" ");
    expect(text).toContain("Se suman");
    expect(text).toContain("suma parcial");
    expect(text).toContain("Simulación técnica, no observación oficial");
  });
});

describe("formatos", () => {
  it("ancla en porcentaje, dirección corta y recibo", () => {
    expect(formatBpsPercent(3158)).toBe("31,6 %");
    expect(formatBpsPercent(5000)).toBe("50,0 %");
    expect(shortAddress("GBM6H4HBGNXGNKM4BX32CC3TCH6ALKDTAFRTNMBNSHB34ZSQL4QGBUPU")).toBe("GBM6H…BUPU");
    expect(receiptFileName("3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c", 2)).toBe("praev-recibo-3a1f6c2e-v2.json");
    expect(ANCHOR_METHOD_LABEL["control"]).toMatch(/control/);
  });
});

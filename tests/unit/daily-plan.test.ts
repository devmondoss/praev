import { describe, expect, it } from "vitest";

import { addDays, classify, isBusinessDay, nextBusinessDays, nextDays, suggestFxThreshold } from "@/domain/questions/daily-plan";

describe("fechas hábiles", () => {
  it("salta fines de semana y feriados de la lista", () => {
    expect(isBusinessDay("2026-12-04")).toBe(true); // viernes
    expect(isBusinessDay("2026-12-05")).toBe(false);
    expect(isBusinessDay("2026-12-06")).toBe(false);
    expect(isBusinessDay("2026-12-08")).toBe(false); // feriado
    expect(nextBusinessDays("2026-12-03", 3)).toEqual(["2026-12-04", "2026-12-07", "2026-12-09"]);
    expect(nextBusinessDays("2026-12-04", 1, [])).toEqual(["2026-12-07"]);
    expect(nextDays("2026-12-01", 3)).toEqual(["2026-12-02", "2026-12-03", "2026-12-04"]);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("suggestFxThreshold", () => {
  it("el siguiente múltiplo de 0,005 por encima del último dato", () => {
    const S = 100_000_000_000_000;
    expect(suggestFxThreshold(346_014_285_714_286, S)).toBe("3.465");
    expect(suggestFxThreshold(346_500_000_000_000, S)).toBe("3.470"); // justo en un múltiplo: sube al siguiente
    expect(suggestFxThreshold(346_499_999_999_999, S)).toBe("3.465");
    expect(suggestFxThreshold(349_900_000_000_000, S)).toBe("3.500");
    expect(suggestFxThreshold(10_000, 10_000)).toBe("1.005"); // escala BR de 4 decimales
    expect(() => suggestFxThreshold(0, S)).toThrow();
    expect(() => suggestFxThreshold(100, 100)).toThrow(/3 decimales/);
  });
});

describe("classify", () => {
  const base = { kind: "fx_daily" as const, date: "2026-12-03", closesAt: 10_000, now: 0 };
  it("publica lo que falta con margen, salta lo existente y lo que cierra ya", () => {
    expect(classify({ ...base, exists: false })).toMatchObject({ publishable: true });
    expect(classify({ ...base, exists: true })).toMatchObject({ publishable: false, exists: true, reason: "ya publicada" });
    expect(classify({ ...base, exists: false, now: 9_500 })).toMatchObject({ publishable: false, exists: false });
    expect(classify({ ...base, exists: false, now: 9_500 }).reason).toMatch(/10 min/);
  });
});

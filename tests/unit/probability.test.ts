import { describe, expect, it } from "vitest";

import { calibrationLine, probabilityBand } from "@/lib/probability";

describe("probabilityBand", () => {
  it("cada banda incluye su tope", () => {
    expect(probabilityBand(0).word).toBe("Casi imposible");
    expect(probabilityBand(500).word).toBe("Casi imposible");
    expect(probabilityBand(501).word).toBe("Muy improbable");
    expect(probabilityBand(2500).word).toBe("Improbable");
    expect(probabilityBand(4000).word).toBe("Improbable");
    expect(probabilityBand(5000).word).toBe("Parejo");
    expect(probabilityBand(6000).word).toBe("Parejo");
    expect(probabilityBand(7000).word).toBe("Probable");
    expect(probabilityBand(9000).word).toBe("Muy probable");
    expect(probabilityBand(10_000).word).toBe("Casi seguro");
  });

  it("recorta lo que se sale de 0–100 %", () => {
    expect(probabilityBand(-50).word).toBe("Casi imposible");
    expect(probabilityBand(12_000).word).toBe("Casi seguro");
  });

  it("el tono acompaña a la banda", () => {
    expect(probabilityBand(1000).tone).toBe("no");
    expect(probabilityBand(5000).tone).toBe("even");
    expect(probabilityBand(9800).tone).toBe("yes");
  });
});

describe("calibrationLine", () => {
  it("dice de cada 10 sin prometer nada", () => {
    expect(calibrationLine(7000)).toBe("Si dices esto en 10 preguntas parecidas, debería ocurrir en unas 7.");
    expect(calibrationLine(0)).toContain("0 de cada 10");
    expect(calibrationLine(10_000)).toContain("10 de cada 10");
    for (const bps of [0, 2500, 5000, 7500, 10_000]) expect(calibrationLine(bps)).not.toMatch(/gan|premio|cuota|dinero/i);
  });
});

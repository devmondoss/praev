import { describe, expect, it } from "vitest";

import { MARKET_SIDES, PICK_FLOW, priceRange } from "@/lib/market";

describe("mercado de picks de dos lados (ADR-056, ADR-057)", () => {
  it("hay exactamente dos acciones: hacer un pick y pedir uno", () => {
    expect(MARKET_SIDES.map((side) => side.id)).toEqual(["hacer", "pedir"]);
    expect(MARKET_SIDES.find((side) => side.id === "hacer")?.href).toBe("#preguntas");
    expect(MARKET_SIDES.find((side) => side.id === "pedir")?.href).toBe("/proponer");
  });

  it("cada acción cabe en un botón: título y una línea corta", () => {
    for (const side of MARKET_SIDES) {
      expect(side.title.length).toBeLessThanOrEqual(16);
      expect(side.sub.length).toBeLessThanOrEqual(36);
    }
  });

  it("los precios salen de la tabla fija del servidor", () => {
    expect(priceRange("tip")).toBe("1 XLM o 1 USDC");
    expect(priceRange("sponsor")).toBe("10 XLM o 1 USDC");
  });

  it("el recorrido de un pick tiene cuatro pasos en orden", () => {
    expect(PICK_FLOW).toEqual(["Se pide", "Se sella", "Se revela", "Se resuelve"]);
  });

  it("ningún texto promete dinero por acertar ni habla de comprar o vender picks (bases §5, ADR-047)", () => {
    const all = [...MARKET_SIDES.flatMap((s) => [s.title, s.sub]), ...PICK_FLOW].join(" ");
    expect(all).not.toMatch(/ganar|gana\b|ganancia|premio|cuota|rendimiento|retorno|multiplica|apuesta|compra|vend/i);
  });
});

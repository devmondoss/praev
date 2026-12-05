import { describe, expect, it } from "vitest";

import { PAYMENT_PRICES } from "@/domain/payments/payment";
import { PAY_ASSETS, PAY_COPY, PAY_NOTE, PAY_PHASE_TEXT, priceLabel } from "@/lib/pay-copy";

describe("precios que ve la persona", () => {
  it("salen de la tabla fija del servidor, sin ceros de más", () => {
    expect(priceLabel("sponsor", "XLM")).toBe("10 XLM");
    expect(priceLabel("sponsor", "USDC")).toBe("1 USDC");
    expect(priceLabel("tip", "XLM")).toBe("1 XLM");
    expect(priceLabel("tip", "USDC")).toBe("1 USDC");
  });

  it("hay un precio para cada activo que ofrece la interfaz", () => {
    for (const asset of PAY_ASSETS) {
      for (const purpose of ["sponsor", "tip"] as const) {
        expect(PAYMENT_PRICES[purpose][asset]).toBeGreaterThan(0n);
      }
    }
  });
});

describe("redacción: el pago nunca se parece a una apuesta (bases §5)", () => {
  const all = [PAY_COPY.sponsor.title, PAY_COPY.sponsor.lead, PAY_COPY.sponsor.action, PAY_COPY.tip.title, PAY_COPY.tip.lead, PAY_COPY.tip.action, PAY_NOTE, ...Object.values(PAY_PHASE_TEXT)].join(" ");

  it("no promete ni insinúa ganancias, premios, cuotas ni rendimientos", () => {
    expect(all).not.toMatch(/ganar|gana\b|ganancia|premio|cuota|rendimiento|retorno|multiplica|apuesta tu/i);
  });

  it("dice que el monto es fijo, que no depende de acertar y que es testnet sin valor", () => {
    expect(PAY_COPY.tip.lead).toMatch(/fijo/);
    expect(PAY_COPY.tip.lead).toMatch(/no depende de si acert/);
    expect(PAY_COPY.sponsor.lead).toMatch(/precio fijo/);
    expect(PAY_COPY.sponsor.lead).toMatch(/no cambia (cómo se resuelve|.*quién acierta)/);
    expect(PAY_NOTE).toMatch(/no tiene valor real/);
    expect(PAY_NOTE).toMatch(/no tiene tu clave/);
  });
});

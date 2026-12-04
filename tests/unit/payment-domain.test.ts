import { Keypair } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";

import {
  amountToStroops,
  canonicalAmount,
  parsePaymentRequest,
  PAYMENT_DISCLAIMER,
  paymentMemoHash,
  paymentMemoPreimage,
  paymentRequestHash,
  PaymentInputError,
  priceAmount,
  stroopsToAmount,
} from "@/domain/payments/payment";
import { CIRCLE_MAINNET_USDC_ISSUER, CIRCLE_TESTNET_USDC_ISSUER } from "@/lib/stellar/assets";

const payer = Keypair.random().publicKey();
const maker = Keypair.random().publicKey();
const questionId = "3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c";

describe("precios fijos", () => {
  it("el patrocinio cuesta 10 XLM o 1 USDC, y la propina 1", () => {
    expect(priceAmount("sponsor", "XLM")).toBe("10.0000000");
    expect(priceAmount("sponsor", "USDC")).toBe("1.0000000");
    expect(priceAmount("tip", "XLM")).toBe("1.0000000");
    expect(priceAmount("tip", "USDC")).toBe("1.0000000");
  });

  it("normaliza a 7 decimales y rechaza lo que no es un monto", () => {
    expect(canonicalAmount("10")).toBe("10.0000000");
    expect(canonicalAmount("1.5")).toBe("1.5000000");
    expect(stroopsToAmount(amountToStroops("10.0000000"))).toBe("10.0000000");
    expect(() => amountToStroops("10.12345678")).toThrow(PaymentInputError);
    expect(() => amountToStroops("-1")).toThrow(PaymentInputError);
    expect(() => amountToStroops("1e2")).toThrow(PaymentInputError);
  });

  it("no confunde el USDC de testnet con el de mainnet", () => {
    expect(CIRCLE_TESTNET_USDC_ISSUER).not.toBe(CIRCLE_MAINNET_USDC_ISSUER);
    expect(CIRCLE_TESTNET_USDC_ISSUER.startsWith("G")).toBe(true);
  });
});

describe("memo del pago", () => {
  const parts = {
    purpose: "sponsor" as const,
    asset: "USDC" as const,
    amount: "1.0000000",
    payer,
    destination: maker,
    referenceType: "question" as const,
    referenceId: questionId,
    questionId,
  };

  it("el preimage es el texto documentado, línea por línea", () => {
    expect(paymentMemoPreimage(parts)).toBe(
      [
        "praev.pay.v1",
        "purpose:sponsor",
        "asset:USDC",
        `issuer:${CIRCLE_TESTNET_USDC_ISSUER}`,
        "amount:1.0000000",
        `payer:${payer}`,
        `destination:${maker}`,
        `reference:question:${questionId}`,
        `question:${questionId}`,
      ].join("\n"),
    );
  });

  it("XLM deja el emisor en un guion y el hash es sha-256 del texto", async () => {
    const xlm = paymentMemoPreimage({ ...parts, asset: "XLM", amount: "10.0000000" });
    expect(xlm).toContain("issuer:-");
    expect(xlm).not.toContain(CIRCLE_TESTNET_USDC_ISSUER);
    expect(await paymentMemoHash(xlm)).toMatch(/^[0-9a-f]{64}$/);
    expect(await paymentRequestHash(parts)).toBe(await paymentRequestHash({ ...parts }));
    expect(await paymentRequestHash(parts)).not.toBe(await paymentRequestHash({ ...parts, amount: "10.0000000" }));
  });
});

describe("parsePaymentRequest", () => {
  it("el patrocinio no acepta monto ni destino: el servidor los fija", () => {
    const parsed = parsePaymentRequest({
      purpose: "sponsor",
      asset: "XLM",
      payer,
      reference: { type: "question", id: questionId },
    });
    expect(parsed).toMatchObject({ purpose: "sponsor", amount: "10.0000000", referenceId: questionId, questionId, destination: "" });
    expect(() =>
      parsePaymentRequest({ purpose: "sponsor", asset: "XLM", payer, reference: { type: "question", id: questionId }, amount: "1" }),
    ).toThrow(PaymentInputError);
    expect(() => parsePaymentRequest({ purpose: "bet", asset: "XLM", payer })).toThrow(/sponsor o tip/);
    expect(PAYMENT_DISCLAIMER).toMatch(/valor real/);
    expect(PAYMENT_DISCLAIMER).toMatch(/no depende del resultado/);
  });

  it("la propina va al maker y puede citar una pregunta", () => {
    const parsed = parsePaymentRequest({ purpose: "tip", asset: "USDC", payer, maker, questionId });
    expect(parsed).toMatchObject({
      purpose: "tip",
      amount: "1.0000000",
      destination: maker,
      referenceType: "maker",
      referenceId: maker,
      questionId,
    });
  });
});

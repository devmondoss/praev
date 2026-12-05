import { Account, Asset, Keypair, Memo, Operation, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";

import { paymentMemoHash, paymentMemoPreimage } from "@/domain/payments/payment";
import { TESTNET_PASSPHRASE } from "@/lib/env";
import { CIRCLE_MAINNET_USDC_ISSUER, CIRCLE_TESTNET_USDC_ISSUER } from "@/lib/stellar/assets";
import { buildUnsignedPayment, parsePaymentEnvelope, PaymentTxError } from "@/server/stellar/payment-tx";

const source = Keypair.random();
const destination = Keypair.random();

async function built(asset: "XLM" | "USDC" = "XLM") {
  const amount = asset === "XLM" ? "10.0000000" : "1.0000000";
  const memoHash = await paymentMemoHash(
    paymentMemoPreimage({
      purpose: "sponsor",
      asset,
      amount,
      payer: source.publicKey(),
      destination: destination.publicKey(),
      referenceType: "question",
      referenceId: "3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c",
      questionId: "3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c",
    }),
  );
  return {
    memoHash,
    amount,
    ...buildUnsignedPayment({
      source: source.publicKey(),
      sequence: "100",
      destination: destination.publicKey(),
      asset,
      amount,
      memoHash,
      maxTime: 1_800_000_000,
    }),
  };
}

function sign(xdr: string, signer = source) {
  const tx = TransactionBuilder.fromXDR(xdr, TESTNET_PASSPHRASE);
  if (!(tx instanceof Transaction)) throw new Error("se esperaba una transacción simple");
  tx.sign(signer);
  return { xdr: tx.toXDR(), hash: Buffer.from(tx.hash()).toString("hex"), tx };
}

describe("buildUnsignedPayment / parsePaymentEnvelope", () => {
  it("arma un pago XLM de testnet cuyo memo es el hash del preimage, y firmar no cambia el hash", async () => {
    const tx = await built();
    const parsed = parsePaymentEnvelope(tx.unsignedXdr, { requireSignature: false });
    expect(parsed).toMatchObject({
      hash: tx.txHash,
      source: source.publicKey(),
      destination: destination.publicKey(),
      asset: "XLM",
      issuer: null,
      amount: "10.0000000",
      memoHash: tx.memoHash,
      signed: false,
    });
    const signed = sign(tx.unsignedXdr);
    expect(signed.hash).toBe(tx.txHash);
    expect(parsePaymentEnvelope(signed.xdr, { requireSignature: true }).signed).toBe(true);
    expect(() => parsePaymentEnvelope(tx.unsignedXdr, { requireSignature: true })).toThrow(/no está firmada/);
  });

  it("acepta USDC solo si el emisor es el de Circle en testnet", async () => {
    const tx = await built("USDC");
    expect(parsePaymentEnvelope(tx.unsignedXdr, { requireSignature: false })).toMatchObject({
      asset: "USDC",
      issuer: CIRCLE_TESTNET_USDC_ISSUER,
      amount: "1.0000000",
    });

    const foreign = new TransactionBuilder(new Account(source.publicKey(), "100"), {
      fee: "100",
      networkPassphrase: TESTNET_PASSPHRASE,
    })
      .addOperation(
        Operation.payment({
          destination: destination.publicKey(),
          asset: new Asset("USDC", CIRCLE_MAINNET_USDC_ISSUER),
          amount: "1.0000000",
        }),
      )
      .setTimeout(60)
      .build();
    expect(() => parsePaymentEnvelope(foreign.toXDR(), { requireSignature: false })).toThrow(PaymentTxError);
  });

  it("rechaza fee-bump, memo de texto, XDR basura y una operación de más", async () => {
    const tx = await built();
    const inner = sign(tx.unsignedXdr).tx;
    const bump = TransactionBuilder.buildFeeBumpTransaction(source.publicKey(), "200", inner, TESTNET_PASSPHRASE);
    bump.sign(source);
    expect(() => parsePaymentEnvelope(bump.toXDR(), { requireSignature: true })).toThrow(/fee-bump/);

    const text = new TransactionBuilder(new Account(source.publicKey(), "100"), {
      fee: "100",
      networkPassphrase: TESTNET_PASSPHRASE,
    })
      .addOperation(Operation.payment({ destination: destination.publicKey(), asset: Asset.native(), amount: "1" }))
      .addMemo(Memo.text("praev"))
      .setTimeout(60)
      .build();
    expect(() => parsePaymentEnvelope(text.toXDR(), { requireSignature: false })).toThrow(/memo hash/);
    expect(() => parsePaymentEnvelope("no-es-xdr", { requireSignature: false })).toThrow(PaymentTxError);
  });
});

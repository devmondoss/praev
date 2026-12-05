import { Keypair, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { describe, expect, it, vi } from "vitest";

import { paymentMemoHash, paymentMemoPreimage } from "@/domain/payments/payment";
import { TESTNET_PASSPHRASE } from "@/lib/env";
import { HORIZON_TESTNET } from "@/lib/funding";
import { CIRCLE_TESTNET_USDC_ISSUER } from "@/lib/stellar/assets";
import { accountView, failureCode, horizonPaymentChain } from "@/server/stellar/horizon-payments";
import { buildUnsignedPayment } from "@/server/stellar/payment-tx";

const source = Keypair.random();
const destination = Keypair.random();

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

async function signedPayment() {
  const memoHash = await paymentMemoHash(
    paymentMemoPreimage({
      purpose: "tip",
      asset: "XLM",
      amount: "1.0000000",
      payer: source.publicKey(),
      destination: destination.publicKey(),
      referenceType: "maker",
      referenceId: destination.publicKey(),
      questionId: null,
    }),
  );
  const built = buildUnsignedPayment({
    source: source.publicKey(),
    sequence: "50",
    destination: destination.publicKey(),
    asset: "XLM",
    amount: "1.0000000",
    memoHash,
    maxTime: 1_800_000_000,
  });
  const tx = TransactionBuilder.fromXDR(built.unsignedXdr, TESTNET_PASSPHRASE);
  if (!(tx instanceof Transaction)) throw new Error("fee bump");
  tx.sign(source);
  return { xdr: tx.toXDR(), hash: Buffer.from(tx.hash()).toString("hex"), memoHash };
}

describe("accountView", () => {
  it("distingue saldo nativo, línea de USDC de Circle y otra línea que no cuenta", () => {
    expect(
      accountView({
        sequence: "10",
        balances: [
          { asset_type: "native", balance: "100.0000000" },
          { asset_type: "credit_alphanum4", asset_code: "USDC", asset_issuer: CIRCLE_TESTNET_USDC_ISSUER, balance: "20.0000000" },
          { asset_type: "credit_alphanum4", asset_code: "USDC", asset_issuer: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN", balance: "9" },
        ],
      }),
    ).toEqual({ sequence: "10", native: "100.0000000", usdc: "20.0000000" });
    expect(accountView({ sequence: "10", balances: [{ asset_type: "native", balance: "5" }] })).toEqual({
      sequence: "10",
      native: "5",
      usdc: null,
    });
    expect(accountView({ sequence: "x", balances: [] })).toBeNull();
    expect(accountView({ balances: [] })).toBeNull();
  });
});

describe("horizonPaymentChain", () => {
  it("rechaza cualquier Horizon que no sea el de testnet", () => {
    expect(() => horizonPaymentChain("https://horizon.stellar.org")).toThrow(/testnet/);
    expect(() => horizonPaymentChain("http://horizon-testnet.stellar.org")).toThrow(/testnet/);
  });

  it("lee la cuenta, y 404 es cuenta inexistente", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(String(url).startsWith(`${HORIZON_TESTNET}/accounts/`)).toBe(true);
      return json(404, { status: 404 });
    }) as unknown as typeof fetch;
    await expect(horizonPaymentChain(HORIZON_TESTNET, fetchImpl).inspect(source.publicKey())).resolves.toBeNull();
  });

  it("confirma el sobre que Horizon devuelve, no una copia local", async () => {
    const payment = await signedPayment();
    const calls: string[] = [];
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? "GET"} ${url}`);
      expect(String(url).startsWith(HORIZON_TESTNET)).toBe(true);
      expect(String(url)).not.toContain("horizon.stellar.org/");
      return json(200, { successful: true, hash: payment.hash, ledger: 4242, envelope_xdr: payment.xdr });
    }) as unknown as typeof fetch;
    const result = await horizonPaymentChain(HORIZON_TESTNET, fetchImpl).submit(payment.xdr);
    expect(result).toMatchObject({
      state: "success",
      ledger: 4242,
      txHash: payment.hash,
      observed: { amount: "1.0000000", asset: "XLM", memoHash: payment.memoHash, destination: destination.publicKey() },
    });
    expect(calls[0]).toMatch(/^POST /);
  });

  it("si la red dice tx_bad_seq, relee la tx y la acredita solo si ya entró", async () => {
    const payment = await signedPayment();
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        return json(400, { extras: { result_codes: { transaction: "tx_bad_seq", operations: ["op_success"] } } });
      }
      return json(200, { successful: true, hash: payment.hash, ledger: 7, envelope_xdr: payment.xdr });
    }) as unknown as typeof fetch;
    await expect(horizonPaymentChain(HORIZON_TESTNET, fetchImpl).submit(payment.xdr)).resolves.toMatchObject({ state: "success", ledger: 7 });
  });

  it("un rechazo de la red no es un crédito", async () => {
    const payment = await signedPayment();
    const body = { extras: { result_codes: { transaction: "tx_failed", operations: ["op_no_trust"] } } };
    expect(failureCode(body)).toBe("op_no_trust");
    const fetchImpl = vi.fn(async () => json(400, body)) as unknown as typeof fetch;
    await expect(horizonPaymentChain(HORIZON_TESTNET, fetchImpl).submit(payment.xdr)).resolves.toEqual({ state: "failed", code: "op_no_trust" });
  });

  it("404 al leer una tx es pendiente, no fallo", async () => {
    const fetchImpl = vi.fn(async () => json(404, {})) as unknown as typeof fetch;
    const hash = "ab".repeat(32);
    await expect(horizonPaymentChain(HORIZON_TESTNET, fetchImpl).read(hash)).resolves.toEqual({ state: "pending" });
  });

  it("un 503 es Horizon caído, reintentable", async () => {
    const fetchImpl = vi.fn(async () => json(503, {})) as unknown as typeof fetch;
    await expect(horizonPaymentChain(HORIZON_TESTNET, fetchImpl).inspect(source.publicKey())).rejects.toMatchObject({
      code: "HORIZON_UNAVAILABLE",
    });
  });
});

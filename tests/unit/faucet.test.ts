// Faucet de testnet (ADR-050): reglas puras y servicio con la red inyectada.
import { Keypair, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { describe, expect, it, vi } from "vitest";

import { FAUCET_GRANT, faucetCanPay, faucetPlan } from "@/domain/faucet";
import { TESTNET_PASSPHRASE } from "@/lib/env";
import { claimFaucet, type FaucetPorts, type FaucetSubmit } from "@/server/faucet/service";
import type { AccountView } from "@/server/stellar/horizon-payments";

vi.mock("server-only", () => ({}));

const faucet = Keypair.random();
const person = Keypair.random();
const view = (native: string): AccountView => ({ sequence: "100", native, usdc: null });

function ports(over: { secret?: string | null; accounts?: Map<string, AccountView>; sent?: FaucetSubmit } = {}) {
  const accounts = over.accounts ?? new Map([[faucet.publicKey(), view("9000.0000000")]]);
  const submitted: string[] = [];
  const result: FaucetPorts = {
    secret: over.secret === undefined ? faucet.secret() : over.secret,
    inspect: async (address) => accounts.get(address) ?? null,
    submit: async (xdr) => {
      submitted.push(xdr);
      return over.sent ?? { state: "success", ledger: 7, hash: "ab".repeat(32), envelopeXdr: xdr };
    },
    now: () => 1_800_000_000,
  };
  return { result, submitted };
}

describe("faucetPlan", () => {
  it("crea la cuenta si no existe, completa si tiene poco y no paga si ya tiene la dotación", () => {
    expect(faucetPlan(null)).toBe("create");
    expect(faucetPlan("0.5000000")).toBe("payment");
    expect(faucetPlan("19.9999999")).toBe("payment");
    expect(faucetPlan("20.0000000")).toBe("enough");
    expect(faucetPlan("10000.0000000")).toBe("enough");
  });

  it("ante un saldo ilegible no paga", () => {
    expect(faucetPlan("no")).toBe("enough");
  });

  it("el faucet conserva una reserva", () => {
    expect(faucetCanPay("22.0000000")).toBe(true);
    expect(faucetCanPay("21.9999999")).toBe(false);
  });
});

describe("claimFaucet", () => {
  it("crea una cuenta nueva con la dotación y devuelve el enlace de la transacción", async () => {
    const { result, submitted } = ports();
    const out = await claimFaucet(result, { address: person.publicKey() });
    expect(out).toMatchObject({ state: "sent", amount: FAUCET_GRANT, txHash: "ab".repeat(32) });
    expect(out.state === "sent" && out.explorer).toContain("ab".repeat(32));

    const tx = TransactionBuilder.fromXDR(submitted[0], TESTNET_PASSPHRASE);
    expect("operations" in tx && tx.operations).toHaveLength(1);
    const op = "operations" in tx ? tx.operations[0] : null;
    expect(op).toMatchObject({ type: "createAccount", destination: person.publicKey(), startingBalance: FAUCET_GRANT });
    expect("source" in tx && tx.source).toBe(faucet.publicKey());
    expect("signatures" in tx && tx.signatures).toHaveLength(1);
  });

  it("a una cuenta que existe con poco saldo le envía un pago nativo", async () => {
    const accounts = new Map([
      [faucet.publicKey(), view("9000.0000000")],
      [person.publicKey(), view("1.0000000")],
    ]);
    const { result, submitted } = ports({ accounts });
    await claimFaucet(result, { address: person.publicKey() });
    const tx = TransactionBuilder.fromXDR(submitted[0], TESTNET_PASSPHRASE);
    const op = "operations" in tx ? tx.operations[0] : null;
    expect(op).toMatchObject({ type: "payment", destination: person.publicKey(), amount: FAUCET_GRANT });
    expect((op as ReturnType<typeof Operation.fromXDRObject> & { asset: { isNative(): boolean } }).asset.isNative()).toBe(true);
  });

  it("no regala más a quien ya tiene la dotación", async () => {
    const accounts = new Map([
      [faucet.publicKey(), view("9000.0000000")],
      [person.publicKey(), view("10000.0000000")],
    ]);
    const { result, submitted } = ports({ accounts });
    await expect(claimFaucet(result, { address: person.publicKey() })).resolves.toEqual({ state: "enough", amount: FAUCET_GRANT });
    expect(submitted).toHaveLength(0);
  });

  it("sin semilla el faucet está apagado y no toca la red", async () => {
    const { result, submitted } = ports({ secret: null });
    await expect(claimFaucet(result, { address: person.publicKey() })).rejects.toMatchObject({ code: "FAUCET_UNAVAILABLE" });
    expect(submitted).toHaveLength(0);
  });

  it("sin fondos suficientes no envía", async () => {
    const accounts = new Map([[faucet.publicKey(), view("21.0000000")]]);
    const { result, submitted } = ports({ accounts });
    await expect(claimFaucet(result, { address: person.publicKey() })).rejects.toMatchObject({ code: "FAUCET_UNAVAILABLE" });
    expect(submitted).toHaveLength(0);
  });

  it("rechaza direcciones inválidas y la propia cuenta del faucet", async () => {
    const { result } = ports();
    for (const body of [null, {}, { address: 5 }, { address: "G123" }, { address: faucet.publicKey() }]) {
      await expect(claimFaucet(result, body)).rejects.toMatchObject({ code: "INVALID_INPUT" });
    }
  });

  it("traduce lo que diga la red: pendiente es reintentable y rechazo es error, sin filtrar la semilla", async () => {
    await expect(claimFaucet(ports({ sent: { state: "pending" } }).result, { address: person.publicKey() })).rejects.toMatchObject({
      code: "HORIZON_UNAVAILABLE",
    });
    const rejected = claimFaucet(ports({ sent: { state: "failed", code: "op_low_reserve" } }).result, { address: person.publicKey() });
    await expect(rejected).rejects.toMatchObject({ code: "INTERNAL_ERROR" });
    await rejected.catch((error: Error) => expect(error.message).not.toContain(faucet.secret()));
  });
});

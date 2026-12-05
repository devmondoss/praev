// Pagos: preparar → firmar → enviar → acreditar una sola vez. Postgres real
// (PGlite), XDR real y una red falsa que devuelve lo que Horizon devolvería.
import { Account, Asset, Keypair, Memo, Operation, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { beforeEach, describe, expect, it } from "vitest";

import { MAX_PAYMENT_PREPARES_PER_10_MIN } from "@/domain/payments/payment";
import { hashQuestionSpec } from "@/domain/questions/spec";
import { TESTNET_PASSPHRASE } from "@/lib/env";
import { sha256Hex } from "@/lib/hash";
import { CIRCLE_MAINNET_USDC_ISSUER } from "@/lib/stellar/assets";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ensureDeployment } from "@/server/db/deployments";
import { createIntent } from "@/server/db/intents";
import { insertQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import { paymentState, preparePayment, submitPayment, type PaymentPorts } from "@/server/payments/service";
import type { AccountView, ChainResult, PaymentChain } from "@/server/stellar/horizon-payments";
import { parsePaymentEnvelope } from "@/server/stellar/payment-tx";

import { migratedDb } from "../helpers/pglite";
import { fx } from "../helpers/specs";

const payer = Keypair.random();
const maker = Keypair.random();
const treasury = Keypair.random();
const NOW = 1_764_900_000;
const QUESTION = fx().id;

class FakeChain implements PaymentChain {
  accounts = new Map<string, AccountView>();
  submitResult: ChainResult = { state: "pending" };
  readResult: ChainResult = { state: "pending" };
  submits = 0;
  reads = 0;
  async inspect(address: string) {
    return this.accounts.get(address) ?? null;
  }
  async submit() {
    this.submits += 1;
    return this.submitResult;
  }
  async read() {
    this.reads += 1;
    return this.readResult;
  }
}

const funded = (sequence = "100", native = "10000.0000000", usdc: string | null = "20.0000000"): AccountView => ({
  sequence,
  native,
  usdc,
});

function sign(xdr: string, signer = payer) {
  const tx = TransactionBuilder.fromXDR(xdr, TESTNET_PASSPHRASE);
  if (!(tx instanceof Transaction)) throw new Error("se esperaba una transacción simple");
  tx.sign(signer);
  return tx.toXDR();
}

function successOf(signedXdr: string, ledger = 42): ChainResult {
  const observed = parsePaymentEnvelope(signedXdr, { requireSignature: true });
  return { state: "success", ledger, txHash: observed.hash, observed };
}

let db: Db;
let deploymentId: string;
let chain: FakeChain;

const ports = (over: Partial<PaymentPorts> = {}): PaymentPorts => ({
  db,
  deploymentId,
  now: () => NOW,
  treasury: treasury.publicKey(),
  chain,
  ...over,
});

const sponsor = (over: Record<string, unknown> = {}) =>
  preparePayment(ports(), {
    purpose: "sponsor",
    asset: "XLM",
    payer: payer.publicKey(),
    reference: { type: "question", id: QUESTION },
    ...over,
  });

async function seedForecast(address: string) {
  await db.query(
    `insert into forecasts (question_id, address, seq, commitment, ledger_time, tx_hash, ledger)
     values ($1::uuid, $2, 1, $3, 1700000000, $4, 1)`,
    [QUESTION, address, "ab".repeat(32), "cd".repeat(32)],
  );
}

beforeEach(async () => {
  db = await migratedDb();
  deploymentId = await ensureDeployment(db, DEPLOYMENT);
  const { bytes, specHash } = await hashQuestionSpec(fx());
  await insertQuestion(db, { deploymentId, specBytes: bytes, specHash, status: "OPEN" });
  chain = new FakeChain();
  chain.accounts.set(payer.publicKey(), funded());
  chain.accounts.set(maker.publicKey(), funded());
  chain.accounts.set(treasury.publicKey(), funded());
});

describe("preparePayment", () => {
  it("entrega un XLM de patrocinio sin firmar, al precio fijo y hacia la tesorería", async () => {
    const prepared = await sponsor();
    expect(prepared.reused).toBe(false);
    expect(prepared.networkPassphrase).toBe(TESTNET_PASSPHRASE);
    expect(prepared.disclaimer).toMatch(/no depende del resultado/);
    expect(prepared.payment).toMatchObject({
      purpose: "sponsor",
      asset: "XLM",
      amount: "10.0000000",
      assetIssuer: null,
      payer: payer.publicKey(),
      destination: treasury.publicKey(),
      referenceType: "question",
      referenceId: QUESTION,
    });
    const parsed = parsePaymentEnvelope(prepared.unsignedXdr, { requireSignature: false });
    expect(parsed.memoHash).toBe(prepared.payment.memoHash);
    expect(parsed.hash).toBe(prepared.txHash);
    expect(sign(prepared.unsignedXdr)).toBeTruthy();
    expect(Buffer.from(TransactionBuilder.fromXDR(sign(prepared.unsignedXdr), TESTNET_PASSPHRASE).hash()).toString("hex")).toBe(prepared.txHash);
    const again = await sponsor();
    expect(again.reused).toBe(true);
    expect(again.txHash).toBe(prepared.txHash);
    const [n] = await db.query<{ n: unknown }>(`select count(*) as n from payments`);
    expect(Number(n!.n)).toBe(1);
  });

  it("no deja elegir el monto, la pregunta ajena ni un borrador", async () => {
    await expect(sponsor({ amount: "1" })).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(sponsor({ reference: { type: "question", id: "00000000-0000-4000-8000-000000000099" } })).rejects.toMatchObject({
      code: "QUESTION_NOT_FOUND",
    });
    await db.query(`update questions set status = 'DRAFT'`);
    await expect(sponsor()).rejects.toMatchObject({ code: "QUESTION_NOT_FOUND" });
    expect(chain.submits).toBe(0);
  });

  it("sin tesorería configurada no prepara un patrocinio y responde 503, no 500", async () => {
    await expect(preparePayment(ports({ treasury: null }), {
      purpose: "sponsor",
      asset: "XLM",
      payer: payer.publicKey(),
      reference: { type: "question", id: QUESTION },
    })).rejects.toMatchObject({ code: "PAYMENTS_UNAVAILABLE" });
  });

  it("exige línea de confianza y saldo antes de armar la tx, con un error claro", async () => {
    chain.accounts.set(treasury.publicKey(), funded("100", "10000.0000000", null));
    await expect(
      preparePayment(ports(), { purpose: "sponsor", asset: "USDC", payer: payer.publicKey(), reference: { type: "question", id: QUESTION } }),
    ).rejects.toMatchObject({ code: "TRUSTLINE_REQUIRED" });
    chain.accounts.set(treasury.publicKey(), funded());
    chain.accounts.set(payer.publicKey(), funded("100", "10000.0000000", null));
    await expect(
      preparePayment(ports(), { purpose: "sponsor", asset: "USDC", payer: payer.publicKey(), reference: { type: "question", id: QUESTION } }),
    ).rejects.toThrow(/Tu cuenta/);
    chain.accounts.set(payer.publicKey(), funded("100", "10000.0000000", "0.1000000"));
    await expect(
      preparePayment(ports(), { purpose: "sponsor", asset: "USDC", payer: payer.publicKey(), reference: { type: "question", id: QUESTION } }),
    ).rejects.toThrow(/insuficiente/);
    chain.accounts.set(payer.publicKey(), funded("100", "2.0000000", null));
    await expect(sponsor()).rejects.toThrow(/insuficiente/);
    chain.accounts.delete(payer.publicKey());
    await expect(sponsor()).rejects.toThrow(/Friendbot/);
    const [n] = await db.query<{ n: unknown }>(`select count(*) as n from payments`);
    expect(Number(n!.n)).toBe(0);
  });

  it("la propina va al maker con tesis sellada y no a uno mismo", async () => {
    await expect(
      preparePayment(ports(), { purpose: "tip", asset: "XLM", payer: payer.publicKey(), maker: maker.publicKey() }),
    ).rejects.toThrow(/tesis sellada/);
    await seedForecast(maker.publicKey());
    const prepared = await preparePayment(ports(), {
      purpose: "tip",
      asset: "XLM",
      payer: payer.publicKey(),
      maker: maker.publicKey(),
      questionId: QUESTION,
    });
    expect(prepared.payment).toMatchObject({ destination: maker.publicKey(), amount: "1.0000000", referenceType: "maker", questionId: QUESTION });
    await seedForecast(payer.publicKey());
    await expect(
      preparePayment(ports(), { purpose: "tip", asset: "XLM", payer: payer.publicKey(), maker: payer.publicKey() }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("patrocina una propuesta abierta y rechaza una rechazada", async () => {
    const id = "11111111-1111-4111-8111-111111111111";
    await db.query(
      `insert into question_proposals (id, requester, proposal, proposal_bytes, proposal_hash, signature, status)
       values ($1::uuid, $2, $3::jsonb, convert_to($4, 'UTF8'), encode(sha256(convert_to($4, 'UTF8')), 'hex'), 'sig', 'submitted')`,
      [id, payer.publicKey(), { schema: "praev.proposal.v1" }, '{"schema":"praev.proposal.v1"}'],
    );
    const prepared = await preparePayment(ports(), {
      purpose: "sponsor",
      asset: "XLM",
      payer: payer.publicKey(),
      reference: { type: "proposal", id },
    });
    expect(prepared.payment.referenceType).toBe("proposal");
    await db.query(`update question_proposals set status = 'rejected' where id = $1::uuid`, [id]);
    chain.accounts.set(payer.publicKey(), funded("101"));
    await expect(
      preparePayment(ports({ now: () => NOW + 5 }), {
        purpose: "sponsor",
        asset: "XLM",
        payer: payer.publicKey(),
        reference: { type: "proposal", id },
      }),
    ).rejects.toMatchObject({ code: "QUESTION_NOT_FOUND" });
  });

  it("limita las preparaciones distintas y deja repetir la misma", async () => {
    await sponsor();
    for (let i = 0; i < MAX_PAYMENT_PREPARES_PER_10_MIN; i++) {
      await createIntent(db, {
        deploymentId,
        action: "payment",
        requestHash: await sha256Hex(new TextEncoder().encode(`extra-${i}`)),
        expected: { payer: payer.publicKey() },
        txHash: await sha256Hex(new TextEncoder().encode(`tx-${i}`)),
        expiresAt: NOW + 600,
      });
    }
    const again = await sponsor();
    expect(again.reused).toBe(true);
    await expect(
      preparePayment(ports(), { purpose: "sponsor", asset: "USDC", payer: payer.publicKey(), reference: { type: "question", id: QUESTION } }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });
});

describe("submitPayment", () => {
  async function ready() {
    const prepared = await sponsor();
    const signedXdr = sign(prepared.unsignedXdr);
    chain.submitResult = successOf(signedXdr);
    return { prepared, signedXdr };
  }

  it("acredita una vez y repetir el mismo sobre devuelve el mismo recibo", async () => {
    const { prepared, signedXdr } = await ready();
    const first = await submitPayment(ports(), { intentId: prepared.intentId, signedXdr });
    expect(first).toMatchObject({ state: "confirmed", ledger: 42, txHash: prepared.txHash });
    expect(first.explorer).toContain(prepared.txHash);
    const second = await submitPayment(ports(), { intentId: prepared.intentId, signedXdr });
    expect(second.state).toBe("confirmed");
    expect(chain.submits).toBe(1);
    const rows = await db.query<{ status: string }>(`select status from payments`);
    expect(rows).toEqual([{ status: "confirmed" }]);
    await expect(sponsor()).rejects.toMatchObject({ code: "ALREADY_PAID" });
  });

  it("no envía una tx distinta, sin firma, vencida o con la fila alterada", async () => {
    const prepared = await sponsor();
    await expect(submitPayment(ports(), { intentId: prepared.intentId, signedXdr: prepared.unsignedXdr })).rejects.toMatchObject({
      code: "INVALID_XDR",
    });
    await expect(submitPayment(ports(), { intentId: prepared.intentId, signedXdr: "%%%" })).rejects.toMatchObject({ code: "INVALID_XDR" });
    const other = new TransactionBuilder(new Account(payer.publicKey(), "100"), {
      fee: "100",
      networkPassphrase: TESTNET_PASSPHRASE,
    })
      .addOperation(Operation.payment({ destination: treasury.publicKey(), asset: Asset.native(), amount: "10" }))
      .addMemo(Memo.hash("11".repeat(32)))
      .setTimeout(60)
      .build();
    other.sign(payer);
    await expect(submitPayment(ports(), { intentId: prepared.intentId, signedXdr: other.toXDR() })).rejects.toMatchObject({
      code: "INTENT_MISMATCH",
    });
    await expect(submitPayment(ports({ now: () => NOW + 601 }), { intentId: prepared.intentId, signedXdr: sign(prepared.unsignedXdr) })).rejects.toMatchObject({
      code: "INTENT_EXPIRED",
    });
    await db.query(`update payments set destination = $2 where tx_hash = $1`, [prepared.txHash, maker.publicKey()]);
    await expect(submitPayment(ports(), { intentId: prepared.intentId, signedXdr: sign(prepared.unsignedXdr) })).rejects.toMatchObject({
      code: "INTEGRITY_ERROR",
    });
    expect(chain.submits).toBe(0);
    const [row] = await db.query<{ status: string }>(`select status from payments`);
    expect(row!.status).toBe("prepared");
  });

  it("rechaza un fee-bump aunque envuelva el pago preparado", async () => {
    const prepared = await sponsor();
    const inner = TransactionBuilder.fromXDR(sign(prepared.unsignedXdr), TESTNET_PASSPHRASE);
    if (!(inner instanceof Transaction)) throw new Error("inner");
    const bump = TransactionBuilder.buildFeeBumpTransaction(payer.publicKey(), "200", inner, TESTNET_PASSPHRASE);
    bump.sign(payer);
    await expect(submitPayment(ports(), { intentId: prepared.intentId, signedXdr: bump.toXDR() })).rejects.toMatchObject({ code: "INVALID_XDR" });
    expect(chain.submits).toBe(0);
  });

  it("no acredita si la red confirma otro monto, y un fallo de red queda failed", async () => {
    const { prepared, signedXdr } = await ready();
    const observed = parsePaymentEnvelope(signedXdr, { requireSignature: true });
    chain.submitResult = { state: "success", ledger: 1, txHash: prepared.txHash, observed: { ...observed, amount: "1.0000000" } };
    await expect(submitPayment(ports(), { intentId: prepared.intentId, signedXdr })).rejects.toMatchObject({ code: "INTEGRITY_ERROR" });
    const [pending] = await db.query<{ status: string }>(`select status from payments`);
    expect(pending!.status).toBe("submitted");
    expect(chain.submits).toBe(1);

    chain.readResult = { state: "failed", code: "op_underfunded" };
    const failed = await submitPayment(ports(), { intentId: prepared.intentId, signedXdr });
    expect(failed.state).toBe("failed");
    expect(failed.reason).toMatch(/insuficiente/);
    expect(chain.submits).toBe(1);
    const again = await paymentState(ports(), prepared.txHash);
    expect(again.state).toBe("failed");
  });

  it("un envío sin resultado queda pendiente y se acredita al releer la misma tx", async () => {
    const { prepared, signedXdr } = await ready();
    chain.submitResult = { state: "pending" };
    const pending = await submitPayment(ports(), { intentId: prepared.intentId, signedXdr });
    expect(pending.state).toBe("submitted");
    chain.readResult = successOf(signedXdr, 77);
    const done = await paymentState(ports(), prepared.txHash);
    expect(done).toMatchObject({ state: "confirmed", ledger: 77 });
    expect(chain.submits).toBe(1);
    const rows = await db.query(`select status from payments where status = 'confirmed'`);
    expect(rows).toHaveLength(1);
  });

  it("la base rechaza un segundo crédito, un emisor de mainnet y un memo alterado", async () => {
    const prepared = await sponsor();
    await expect(db.query(`update payments set memo_preimage = 'alterado' where tx_hash = $1`, [prepared.txHash])).rejects.toThrow();
    await expect(db.query(`update payments set status = 'confirmed' where tx_hash = $1`, [prepared.txHash])).rejects.toThrow();
    await expect(
      db.query(
        `update payments set asset_code = 'USDC', asset_issuer = $2, amount = '1.0000000', amount_stroops = 10000000 where tx_hash = $1`,
        [prepared.txHash, CIRCLE_MAINNET_USDC_ISSUER],
      ),
    ).rejects.toThrow();
    const intent = await createIntent(db, {
      deploymentId,
      action: "payment",
      requestHash: "11".repeat(32),
      expected: { payer: payer.publicKey() },
      txHash: "22".repeat(32),
      expiresAt: NOW + 600,
    });
    await expect(
      db.query(
        `insert into payments (
           id, deployment_id, intent_id, network, purpose, asset_code, asset_issuer, amount, amount_stroops,
           payer, destination, reference_type, reference_id, question_id, memo_preimage, memo_hash,
           request_hash, unsigned_xdr, tx_hash, status, expires_at
         )
         select gen_random_uuid(), deployment_id, $2::uuid, network, purpose, asset_code, asset_issuer, amount, amount_stroops,
           payer, destination, reference_type, reference_id, question_id, memo_preimage, memo_hash,
           request_hash, unsigned_xdr, tx_hash, status, expires_at
         from payments where tx_hash = $1`,
        [prepared.txHash, intent.id],
      ),
    ).rejects.toThrow();
  });

  it("permite una segunda propina, que es otra transacción, y no un segundo crédito de la misma", async () => {
    await seedForecast(maker.publicKey());
    const first = await preparePayment(ports(), { purpose: "tip", asset: "XLM", payer: payer.publicKey(), maker: maker.publicKey() });
    const signed = sign(first.unsignedXdr);
    chain.submitResult = successOf(signed);
    await submitPayment(ports(), { intentId: first.intentId, signedXdr: signed });
    chain.accounts.set(payer.publicKey(), funded("101"));
    const second = await preparePayment(ports({ now: () => NOW + 5 }), {
      purpose: "tip",
      asset: "XLM",
      payer: payer.publicKey(),
      maker: maker.publicKey(),
    });
    expect(second.txHash).not.toBe(first.txHash);
    const signed2 = sign(second.unsignedXdr);
    chain.submitResult = successOf(signed2, 43);
    await submitPayment(ports({ now: () => NOW + 5 }), { intentId: second.intentId, signedXdr: signed2 });
    const rows = await db.query(`select tx_hash from payments where status = 'confirmed'`);
    expect(rows).toHaveLength(2);
  });
});

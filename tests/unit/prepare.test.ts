// Firma humana: prepare → (wallet firma) → submit → estado, y el revelado desde
// el recibo. Postgres real (PGlite), XDR real firmado en local y una cadena falsa.
import { Account, Keypair, Memo, Networks, Operation, type Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { beforeEach, describe, expect, it } from "vitest";

import { sealThesis } from "@/domain/forecasts/thesis";
import { hashQuestionSpec } from "@/domain/questions/spec";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ensureDeployment } from "@/server/db/deployments";
import { getIntent } from "@/server/db/intents";
import { insertQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import {
  MAX_PREPARES_PER_10_MIN,
  MIN_SECONDS_TO_SIGN,
  type PrepareChain,
  prepareForecast,
  revealFromReceipt,
  submitSigned,
  transactionState,
  type TxStatus,
} from "@/server/forecasts/prepare";

import { migratedDb } from "../helpers/pglite";
import { CURATOR, fx, RESOLVER } from "../helpers/specs";

const WALLET = Keypair.random();

/** Tx real de testnet (una operación cualquiera): sirve para probar el hash y las firmas. */
function buildTx(signer: Keypair | null, memo = "a") {
  const tx = new TransactionBuilder(new Account(WALLET.publicKey(), "100"), { fee: "100", networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.bumpSequence({ bumpTo: "200" }))
    .addMemo(Memo.text(memo))
    .setTimebounds(0, 4_000_000_000)
    .build();
  if (signer) tx.sign(signer);
  return { tx, xdr: tx.toXDR(), hash: Buffer.from(tx.hash()).toString("hex") };
}

class FakeChain implements PrepareChain {
  calls: string[] = [];
  latest = 0;
  built = buildTx(null);
  sendResult: TxStatus & { txHash?: string } = { state: "success", ledger: 77 };
  statusResult: TxStatus = { state: "not_found" };
  async latestSeq() {
    return this.latest;
  }
  async buildSubmitForecast() {
    this.calls.push("build");
    return { unsignedXdr: this.built.xdr, txHash: this.built.hash, maxTime: 4_000_000_000 };
  }
  async send() {
    this.calls.push("send");
    return { ...this.sendResult, txHash: this.built.hash } as TxStatus & { txHash: string };
  }
  async status() {
    return this.statusResult;
  }
}

const thesis = (over: Record<string, unknown> = {}) => ({
  schema: "praev.thesis.v1",
  questionId: fx().id,
  forecaster: WALLET.publicKey(),
  seq: 1,
  kind: "human",
  probabilityBps: 7000,
  anchorBps: 5000,
  factors: [{ label: "Presión compradora", direction: "up" }],
  evidence: [],
  changeMyMind: "Si el BCRP interviene",
  note: "",
  informationCutoff: fx().closesAt - 7200,
  agent: null,
  salt: "11".repeat(32),
  ...over,
});

let db: Db;
let deploymentId: string;
let chain: FakeChain;
let confirmed = 0;
const NOW = () => fx().closesAt - 3600;
const ports = () => ({ db, deploymentId, chain, now: NOW, afterConfirm: async () => void (confirmed += 1) });

beforeEach(async () => {
  db = await migratedDb();
  deploymentId = await ensureDeployment(db, DEPLOYMENT);
  const { bytes, specHash } = await hashQuestionSpec(fx());
  await insertQuestion(db, { deploymentId, specBytes: bytes, specHash, status: "OPEN" });
  chain = new FakeChain();
  confirmed = 0;
});

describe("prepareForecast", () => {
  it("guarda los bytes, crea el intent con lo esperado y entrega la tx sin firmar", async () => {
    const prepared = await prepareForecast(ports(), thesis());
    expect(prepared.unsignedXdr).toBe(chain.built.xdr);
    expect(prepared.expected).toMatchObject({ forecaster: WALLET.publicKey(), seq: 1, commitment: prepared.commitment });
    expect(prepared.expiresAt).toBe(fx().closesAt); // min(vencimiento de la tx, cierre)
    const intent = await getIntent(db, prepared.intentId);
    expect(intent).toMatchObject({ action: "forecast", state: "prepared", txHash: chain.built.hash });
    const [payload] = await db.query<{ n: unknown; source: string }>(`select count(*) as n, min(source) as source from thesis_payloads`);
    expect(Number(payload!.n)).toBe(1);
    expect(payload!.source).toBe("prepare");
  });

  it("rechaza lo que no debe, con códigos estándar y sin guardar nada", async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ kind: "agent", agent: { model: "m", provider: "p", promptVersion: "v" } }, "INVALID_INPUT"],
      [{ questionId: "00000000-0000-4000-8000-000000000999" }, "QUESTION_NOT_FOUND"],
      [{ forecaster: CURATOR }, "ROLE_CONFLICT"],
      [{ forecaster: RESOLVER }, "ROLE_CONFLICT"],
      [{ probabilityBps: 10_001 }, "INVALID_INPUT"],
      [{ informationCutoff: NOW() + 5 }, "INVALID_INPUT"],
      [{ seq: 2 }, "SEQ_CONFLICT"],
    ];
    for (const [over, code] of cases) {
      await expect(prepareForecast(ports(), thesis(over)), JSON.stringify(over)).rejects.toMatchObject({ code });
    }
    await expect(prepareForecast({ ...ports(), now: () => fx().closesAt - MIN_SECONDS_TO_SIGN + 1 }, thesis())).rejects.toMatchObject({ code: "QUESTION_CLOSED" });
    await db.query(`update questions set status = 'RESOLVED'`);
    await expect(prepareForecast(ports(), thesis())).rejects.toMatchObject({ code: "TERMINAL" });
    expect(chain.calls).toEqual([]);
    const [n] = await db.query<{ n: unknown }>(`select count(*) as n from thesis_payloads`);
    expect(Number(n!.n)).toBe(0);
  });

  it("limita las preparaciones por dirección y no guarda la que excede", async () => {
    for (let i = 0; i < MAX_PREPARES_PER_10_MIN; i++) {
      chain.built = buildTx(null, `m${i}`);
      await prepareForecast(ports(), thesis({ salt: String(i).padStart(2, "0").repeat(32) }));
    }
    await expect(prepareForecast(ports(), thesis({ salt: "ff".repeat(32) }))).rejects.toMatchObject({ code: "RATE_LIMITED" });
    const [n] = await db.query<{ n: unknown }>(`select count(*) as n from tx_intents`);
    expect(Number(n!.n)).toBe(MAX_PREPARES_PER_10_MIN);
  });

  it("el mensaje de una tesis inválida dice qué campo falló", async () => {
    await expect(prepareForecast(ports(), thesis({ probabilityBps: -1 }))).rejects.toThrow(/probabilityBps/);
  });
});

describe("submitSigned", () => {
  async function prepared() {
    chain.built = buildTx(null, "x");
    return prepareForecast(ports(), thesis());
  }

  it("envía solo la tx preparada y firmada; confirma, reconcilia y es idempotente", async () => {
    const p = await prepared();
    const signed = buildTx(WALLET, "x"); // misma tx, ahora con firma: mismo hash
    expect(signed.hash).toBe(chain.built.hash);
    const first = await submitSigned(ports(), { intentId: p.intentId, signedXdr: signed.xdr });
    expect(first).toMatchObject({ state: "confirmed", txHash: signed.hash, ledger: 77 });
    expect(confirmed).toBe(1);
    expect((await getIntent(db, p.intentId))!.state).toBe("confirmed");

    chain.calls.length = 0;
    const again = await submitSigned(ports(), { intentId: p.intentId, signedXdr: signed.xdr });
    expect(again).toMatchObject({ state: "confirmed", txHash: signed.hash });
    expect(chain.calls).toEqual([]); // no vuelve a enviar
  });

  it("rechaza otra tx, una sin firma, XDR basura, fee-bump e intents desconocidos o vencidos", async () => {
    const p = await prepared();
    await expect(submitSigned(ports(), { intentId: p.intentId, signedXdr: buildTx(WALLET, "otra").xdr })).rejects.toMatchObject({ code: "INTENT_MISMATCH" });
    await expect(submitSigned(ports(), { intentId: p.intentId, signedXdr: buildTx(null, "x").xdr })).rejects.toMatchObject({ code: "INVALID_XDR" });
    await expect(submitSigned(ports(), { intentId: p.intentId, signedXdr: "AAAA" })).rejects.toMatchObject({ code: "INVALID_XDR" });
    const inner = buildTx(WALLET, "x").tx;
    const bump = TransactionBuilder.buildFeeBumpTransaction(WALLET, "200", inner as Transaction, Networks.TESTNET);
    bump.sign(WALLET);
    await expect(submitSigned(ports(), { intentId: p.intentId, signedXdr: bump.toXDR() })).rejects.toMatchObject({ code: "INVALID_XDR" });
    await expect(submitSigned(ports(), { intentId: "00000000-0000-4000-8000-000000000001", signedXdr: "x" })).rejects.toMatchObject({ code: "INTENT_NOT_FOUND" });
    await expect(submitSigned({ ...ports(), now: () => 5_000_000_000 }, { intentId: p.intentId, signedXdr: buildTx(WALLET, "x").xdr })).rejects.toMatchObject({ code: "INTENT_EXPIRED" });
    expect(chain.calls).toEqual(["build"]); // nada de lo rechazado llegó a la red
  });

  it("un envío sin resultado todavía es `submitted` (202), no un éxito; uno fallido queda `failed`", async () => {
    const p = await prepared();
    chain.sendResult = { state: "pending" };
    const signed = buildTx(WALLET, "x");
    expect(await submitSigned(ports(), { intentId: p.intentId, signedXdr: signed.xdr })).toMatchObject({ state: "submitted", ledger: null });
    expect(confirmed).toBe(0);
    expect((await getIntent(db, p.intentId))!.state).toBe("submitted");

    chain.sendResult = { state: "failed", ledger: 9 };
    expect(await submitSigned(ports(), { intentId: p.intentId, signedXdr: signed.xdr })).toMatchObject({ state: "failed" });
    expect((await getIntent(db, p.intentId))!.state).toBe("failed");
  });
});

describe("transactionState", () => {
  it("not_found sigue pendiente; success confirma y reconcilia; un hash desconocido es 404", async () => {
    chain.built = buildTx(null, "y");
    const p = await prepareForecast(ports(), thesis());
    expect(await transactionState(ports(), chain.built.hash)).toMatchObject({ state: "pending" });
    chain.statusResult = { state: "success", ledger: 5 };
    expect(await transactionState(ports(), chain.built.hash)).toMatchObject({ state: "confirmed", ledger: 5 });
    expect(confirmed).toBe(1);
    expect((await getIntent(db, p.intentId))!.state).toBe("confirmed");
    await expect(transactionState(ports(), "ab".repeat(32))).rejects.toMatchObject({ code: "INTENT_NOT_FOUND" });
  });
});

describe("revealFromReceipt", () => {
  const sealOnChain = async () => {
    const sealed = await sealThesis(thesis());
    await db.query(
      `insert into forecasts (question_id, address, seq, commitment, ledger_time, tx_hash, ledger) values ($1::uuid, $2, 1, $3, 5, $4, 5)`,
      [fx().id, WALLET.publicKey(), sealed.commitment, "ab".repeat(32)],
    );
    return sealed;
  };

  it("antes del cierre es 409; al cierre, con el compromiso sellado, guarda el payload", async () => {
    await sealOnChain();
    await expect(revealFromReceipt(db, deploymentId, thesis(), async () => false)).rejects.toMatchObject({ code: "QUESTION_NOT_CLOSED" });
    const ok = await revealFromReceipt(db, deploymentId, thesis(), async () => true);
    expect(ok).toMatchObject({ address: WALLET.publicKey(), seq: 1 });
    const [row] = await db.query<{ source: string }>(`select source from thesis_payloads`);
    expect(row!.source).toBe("receipt");
  });

  it("un recibo que no abre el compromiso on-chain, o de una tesis nunca sellada, es 409", async () => {
    await sealOnChain();
    await expect(revealFromReceipt(db, deploymentId, thesis({ probabilityBps: 7001 }), async () => true)).rejects.toMatchObject({ code: "COMMITMENT_MISMATCH" });
    await expect(revealFromReceipt(db, deploymentId, thesis({ seq: 2 }), async () => true)).rejects.toMatchObject({ code: "COMMITMENT_MISMATCH" });
    await expect(revealFromReceipt(db, deploymentId, { nada: 1 }, async () => true)).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });
});

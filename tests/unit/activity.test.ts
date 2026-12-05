// Actividad reciente: modelo puro y lectura real (PGlite) de lo ya indexado.
import { beforeEach, describe, expect, it, vi } from "vitest";

import { hashQuestionSpec } from "@/domain/questions/spec";
import { sha256Hex } from "@/lib/hash";
import { activityVerb, ago, mergeActivity, type ActivityEvent } from "@/lib/activity";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { loadActivityFor } from "@/server/activity";
import { ensureDeployment } from "@/server/db/deployments";
import { createIntent } from "@/server/db/intents";
import { confirmPayment, insertPayment } from "@/server/db/payments";
import { insertQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";

import { migratedDb } from "../helpers/pglite";
import { fx } from "../helpers/specs";

vi.mock("server-only", () => ({}));

const G = (c: string) => `G${c.repeat(55)}`;
const event = (over: Partial<ActivityEvent>): ActivityEvent => ({
  kind: "forecast",
  address: G("A"),
  txHash: "aa".repeat(32),
  at: 1_000,
  questionId: null,
  title: null,
  mode: null,
  amountLabel: null,
  ...over,
});

describe("mergeActivity", () => {
  it("ordena lo más reciente primero, no repite transacciones y respeta el límite", () => {
    const merged = mergeActivity(
      [event({ txHash: "01".repeat(32), at: 10 }), event({ txHash: "02".repeat(32), at: 30 }), event({ txHash: "02".repeat(32), at: 30 }), event({ txHash: "03".repeat(32), at: 20 })],
      2,
    );
    expect(merged.map((e) => e.at)).toEqual([30, 20]);
  });

  it("vacío o límite cero no devuelve nada", () => {
    expect(mergeActivity([])).toEqual([]);
    expect(mergeActivity([event({})], 0)).toEqual([]);
  });
});

describe("ago", () => {
  it("da minutos, horas y días, y nunca un tiempo negativo", () => {
    expect(ago(1_000, 1_030)).toBe("hace un momento");
    expect(ago(1_000, 1_000 + 5 * 60)).toBe("hace 5 min");
    expect(ago(1_000, 1_000 + 3 * 3600)).toBe("hace 3 h");
    expect(ago(1_000, 1_000 + 2 * 86400)).toBe("hace 2 d");
    expect(ago(2_000, 1_000)).toBe("hace un momento");
  });
});

describe("activityVerb", () => {
  it("describe lo que pasó sin hablar de ganar ni de resultados", () => {
    const texts = [
      activityVerb({ kind: "forecast", amountLabel: null }),
      activityVerb({ kind: "sponsor", amountLabel: "10 XLM" }),
      activityVerb({ kind: "tip", amountLabel: "1 USDC" }),
    ];
    expect(texts).toEqual(["selló un pronóstico", "respaldó una pregunta con 10 XLM", "agradeció un pronóstico con 1 USDC"]);
    for (const text of texts) expect(text).not.toMatch(/gan|premio|cuota|rendimiento/i);
  });
});

describe("loadActivityFor", () => {
  let db: Db;
  let deploymentId: string;
  const QUESTION = fx().id;

  beforeEach(async () => {
    db = await migratedDb();
    deploymentId = await ensureDeployment(db, DEPLOYMENT);
    const { bytes, specHash } = await hashQuestionSpec(fx());
    await insertQuestion(db, { deploymentId, specBytes: bytes, specHash, status: "OPEN" });
  });

  it("sin nada indexado devuelve una lista vacía", async () => {
    await expect(loadActivityFor(db, deploymentId)).resolves.toEqual([]);
  });

  it("junta pronósticos y pagos confirmados, y deja fuera los pagos sin confirmar", async () => {
    await db.query(
      `insert into forecasts (question_id, address, seq, commitment, ledger_time, tx_hash, ledger)
       values ($1::uuid, $2, 1, $3, 1700000100, $4, 5)`,
      [QUESTION, G("B"), "ab".repeat(32), "cd".repeat(32)],
    );
    const pay = async (txHash: string, requestHash: string, confirm: boolean) => {
      const intent = await createIntent(db, {
        deploymentId,
        action: "payment",
        requestHash,
        expected: { payer: G("C") },
        txHash,
        expiresAt: 1_900_000_000,
      });
      const memoPreimage = "praev-pay-v1 sponsor question demo-test";
      const row = await insertPayment(db, {
        deploymentId,
        intentId: intent.id,
        purpose: "sponsor",
        asset: "XLM",
        assetIssuer: null,
        amount: "10.0000000",
        amountStroops: 100_000_000n,
        payer: G("C"),
        destination: G("D"),
        referenceType: "question",
        referenceId: QUESTION,
        questionId: QUESTION,
        memoPreimage,
        memoHash: await sha256Hex(new TextEncoder().encode(memoPreimage)),
        requestHash,
        unsignedXdr: "AAAA".repeat(5),
        txHash,
        expiresAt: 1_900_000_000,
      });
      if (confirm) await confirmPayment(db, row, 9);
    };
    await pay("11".repeat(32), "21".repeat(32), true);
    await pay("12".repeat(32), "22".repeat(32), false);

    const events = await loadActivityFor(db, deploymentId);
    expect(events.map((e) => [e.kind, e.txHash])).toEqual(
      expect.arrayContaining([
        ["forecast", "cd".repeat(32)],
        ["sponsor", "11".repeat(32)],
      ]),
    );
    expect(events).toHaveLength(2);
    const sponsor = events.find((e) => e.kind === "sponsor");
    expect(sponsor).toMatchObject({ address: G("C"), amountLabel: "10 XLM", questionId: QUESTION, title: fx().title });
    expect(events.find((e) => e.kind === "forecast")).toMatchObject({ address: G("B"), at: 1700000100, mode: fx().mode });
  });
});

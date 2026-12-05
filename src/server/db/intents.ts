import "server-only";

import { randomUUID } from "node:crypto";

import type { Db } from "./sql";

export type IntentState = "prepared" | "submitted" | "confirmed" | "failed" | "unknown";

export type Intent = {
  id: string;
  deploymentId: string;
  action: "create" | "forecast" | "resolve" | "invalidate" | "cancel" | "payment";
  requestHash: string;
  expected: Record<string, unknown>;
  txHash: string | null;
  state: IntentState;
  expiresAt: number;
};

type Row = {
  id: string;
  deployment_id: string;
  action: Intent["action"];
  request_hash: string;
  expected: Record<string, unknown>;
  tx_hash: string | null;
  state: IntentState;
  expires_at: number;
};

const COLUMNS = `id, deployment_id, action, request_hash, expected, tx_hash, state, extract(epoch from expires_at)::bigint as expires_at`;

const fromRow = (r: Row): Intent => ({
  id: r.id,
  deploymentId: r.deployment_id,
  action: r.action,
  requestHash: r.request_hash,
  expected: r.expected,
  txHash: r.tx_hash,
  state: r.state,
  expiresAt: Number(r.expires_at),
});

/** Guarda lo que el servidor espera de la tx ANTES de entregarla a firmar: submit solo envía lo que coincide. */
export async function createIntent(
  db: Db,
  input: Omit<Intent, "id" | "state"> & { txHash: string },
): Promise<Intent> {
  const id = randomUUID();
  await db.query(
    `insert into tx_intents (id, deployment_id, action, request_hash, expected, tx_hash, state, expires_at)
     values ($1::uuid, $2::uuid, $3, $4, $5::jsonb, $6, 'prepared', to_timestamp($7::bigint))`,
    // Objeto, no texto: postgres.js serializa los parámetros jsonb con JSON.stringify.
    [id, input.deploymentId, input.action, input.requestHash, input.expected, input.txHash, input.expiresAt],
  );
  const intent = await getIntent(db, id);
  if (!intent) throw new Error("no se pudo guardar el intent");
  return intent;
}

export async function getIntent(db: Db, id: string): Promise<Intent | null> {
  const [row] = await db.query<Row>(`select ${COLUMNS} from tx_intents where id = $1::uuid`, [id]);
  return row ? fromRow(row) : null;
}

export async function getIntentByTx(db: Db, deploymentId: string, txHash: string): Promise<Intent | null> {
  const [row] = await db.query<Row>(
    `select ${COLUMNS} from tx_intents where deployment_id = $1::uuid and tx_hash = $2`,
    [deploymentId, txHash],
  );
  return row ? fromRow(row) : null;
}

/** Solo avanza: una tx confirmada no vuelve a `submitted`. */
const RANK: Record<IntentState, number> = { prepared: 0, submitted: 1, unknown: 2, failed: 3, confirmed: 3 };

export async function setIntentState(db: Db, id: string, state: IntentState): Promise<void> {
  const current = await getIntent(db, id);
  if (!current) throw new Error(`intent ${id} no existe`);
  if (RANK[state] < RANK[current.state] || (current.state === "confirmed" && state !== "confirmed")) return;
  await db.query(`update tx_intents set state = $2 where id = $1::uuid`, [id, state]);
}

import "server-only";

import { randomUUID } from "node:crypto";

import type { AssetCode } from "@/lib/stellar/assets";
import type { Purpose, ReferenceType } from "@/domain/payments/payment";

import { toSafeInt, type Db } from "./sql";

export type PaymentStatus = "prepared" | "submitted" | "confirmed" | "failed";

export type PaymentRow = {
  id: string;
  deploymentId: string;
  intentId: string;
  purpose: Purpose;
  asset: AssetCode;
  assetIssuer: string | null;
  amount: string;
  payer: string;
  destination: string;
  referenceType: ReferenceType;
  referenceId: string;
  questionId: string | null;
  memoPreimage: string;
  memoHash: string;
  requestHash: string;
  unsignedXdr: string;
  txHash: string;
  ledger: number | null;
  status: PaymentStatus;
  failureReason: string | null;
  expiresAt: number;
  confirmedAt: number | null;
};

type SqlRow = {
  id: string;
  deployment_id: string;
  intent_id: string;
  purpose: Purpose;
  asset_code: AssetCode;
  asset_issuer: string | null;
  amount: string;
  payer: string;
  destination: string;
  reference_type: ReferenceType;
  reference_id: string;
  question_id: string | null;
  memo_preimage: string;
  memo_hash: string;
  request_hash: string;
  unsigned_xdr: string;
  tx_hash: string;
  ledger: unknown;
  status: PaymentStatus;
  failure_reason: string | null;
  expires_at: unknown;
  confirmed_at: unknown;
};

const COLUMNS = `
  id, deployment_id, intent_id, purpose, asset_code, asset_issuer, amount, payer, destination,
  reference_type, reference_id, question_id, memo_preimage, memo_hash, request_hash, unsigned_xdr,
  tx_hash, ledger, status, failure_reason,
  extract(epoch from expires_at)::bigint as expires_at,
  extract(epoch from confirmed_at)::bigint as confirmed_at
`;

function fromRow(row: SqlRow): PaymentRow {
  return {
    id: row.id,
    deploymentId: row.deployment_id,
    intentId: row.intent_id,
    purpose: row.purpose,
    asset: row.asset_code,
    assetIssuer: row.asset_issuer,
    amount: row.amount,
    payer: row.payer,
    destination: row.destination,
    referenceType: row.reference_type,
    referenceId: row.reference_id,
    questionId: row.question_id,
    memoPreimage: row.memo_preimage,
    memoHash: row.memo_hash,
    requestHash: row.request_hash,
    unsignedXdr: row.unsigned_xdr,
    txHash: row.tx_hash,
    ledger: row.ledger === null || row.ledger === undefined ? null : toSafeInt(row.ledger, "ledger"),
    status: row.status,
    failureReason: row.failure_reason,
    expiresAt: toSafeInt(row.expires_at, "expires_at"),
    confirmedAt: row.confirmed_at === null || row.confirmed_at === undefined ? null : toSafeInt(row.confirmed_at, "confirmed_at"),
  };
}

export type NewPayment = {
  deploymentId: string;
  intentId: string;
  purpose: Purpose;
  asset: AssetCode;
  assetIssuer: string | null;
  amount: string;
  amountStroops: bigint;
  payer: string;
  destination: string;
  referenceType: ReferenceType;
  referenceId: string;
  questionId: string | null;
  memoPreimage: string;
  memoHash: string;
  requestHash: string;
  unsignedXdr: string;
  txHash: string;
  expiresAt: number;
};

export async function insertPayment(db: Db, input: NewPayment): Promise<PaymentRow> {
  const id = randomUUID();
  await db.query(
    `insert into payments (
       id, deployment_id, intent_id, network, purpose, asset_code, asset_issuer, amount, amount_stroops,
       payer, destination, reference_type, reference_id, question_id, memo_preimage, memo_hash,
       request_hash, unsigned_xdr, tx_hash, status, expires_at
     ) values (
       $1::uuid, $2::uuid, $3::uuid, 'testnet', $4, $5, $6, $7, $8::bigint,
       $9, $10, $11, $12, $13::uuid, $14, $15,
       $16, $17, $18, 'prepared', to_timestamp($19::bigint)
     )`,
    [
      id,
      input.deploymentId,
      input.intentId,
      input.purpose,
      input.asset,
      input.assetIssuer,
      input.amount,
      input.amountStroops.toString(),
      input.payer,
      input.destination,
      input.referenceType,
      input.referenceId,
      input.questionId,
      input.memoPreimage,
      input.memoHash,
      input.requestHash,
      input.unsignedXdr,
      input.txHash,
      input.expiresAt,
    ],
  );
  const row = await getPaymentById(db, id);
  if (!row) throw new Error("no se pudo guardar el pago");
  return row;
}

export async function getPaymentById(db: Db, id: string): Promise<PaymentRow | null> {
  const [row] = await db.query<SqlRow>(`select ${COLUMNS} from payments where id = $1::uuid`, [id]);
  return row ? fromRow(row) : null;
}

export async function getPaymentByIntent(db: Db, intentId: string): Promise<PaymentRow | null> {
  const [row] = await db.query<SqlRow>(`select ${COLUMNS} from payments where intent_id = $1::uuid`, [intentId]);
  return row ? fromRow(row) : null;
}

export async function getPaymentByTx(db: Db, txHash: string): Promise<PaymentRow | null> {
  const [row] = await db.query<SqlRow>(`select ${COLUMNS} from payments where tx_hash = $1`, [txHash]);
  return row ? fromRow(row) : null;
}

/** Preparación todavía vigente de la misma petición. Repetirla no crea otra tx. */
export async function findReusablePrepared(db: Db, deploymentId: string, requestHash: string, now: number): Promise<PaymentRow | null> {
  const [row] = await db.query<SqlRow>(
    `select ${COLUMNS} from payments
     where deployment_id = $1::uuid and request_hash = $2 and status = 'prepared' and expires_at > to_timestamp($3::bigint)
     order by created_at desc
     limit 1`,
    [deploymentId, requestHash, now],
  );
  return row ? fromRow(row) : null;
}

export async function findConfirmedSponsor(
  db: Db,
  deploymentId: string,
  payer: string,
  referenceType: ReferenceType,
  referenceId: string,
): Promise<boolean> {
  const [row] = await db.query<{ id: string }>(
    `select id from payments
     where deployment_id = $1::uuid and purpose = 'sponsor' and status = 'confirmed'
       and payer = $2 and reference_type = $3 and reference_id = $4
     limit 1`,
    [deploymentId, payer, referenceType, referenceId],
  );
  return Boolean(row);
}

export async function countRecentPaymentPrepares(db: Db, deploymentId: string, payer: string): Promise<number> {
  const [row] = await db.query<{ n: unknown }>(
    `select count(*) as n from tx_intents
     where deployment_id = $1::uuid and action = 'payment' and expected ->> 'payer' = $2
       and created_at > now() - interval '10 minutes'`,
    [deploymentId, payer],
  );
  return Number(row?.n ?? 0);
}

export async function questionIsPublic(db: Db, deploymentId: string, questionId: string): Promise<boolean> {
  const [row] = await db.query<{ id: string }>(
    `select id from questions
     where id = $1::uuid and deployment_id = $2::uuid and status not in ('DRAFT', 'REVIEW')`,
    [questionId, deploymentId],
  );
  return Boolean(row);
}

export async function proposalIsOpen(db: Db, proposalId: string): Promise<boolean> {
  const [row] = await db.query<{ id: string }>(
    `select id from question_proposals where id = $1::uuid and status in ('submitted', 'accepted')`,
    [proposalId],
  );
  return Boolean(row);
}

export async function makerHasForecast(db: Db, address: string): Promise<boolean> {
  const [row] = await db.query<{ address: string }>(`select address from forecasts where address = $1 limit 1`, [address]);
  return Boolean(row);
}

export async function markPaymentSubmitted(db: Db, id: string): Promise<boolean> {
  const rows = await db.query<{ id: string }>(
    `update payments set status = 'submitted' where id = $1::uuid and status = 'prepared' returning id`,
    [id],
  );
  return rows.length > 0;
}

export async function markPaymentFailed(db: Db, id: string, code: string): Promise<void> {
  await db.query(
    `update payments set status = 'failed', failure_reason = $2
     where id = $1::uuid and status in ('prepared', 'submitted')`,
    [id, code],
  );
}

/**
 * Pasa a `confirmed` solo si la fila sigue diciendo lo mismo que vimos en la
 * red. Repetir la misma confirmación no crea otra fila: el hash es único.
 * Devuelve false si la fila no coincide (no se acredita).
 */
export async function confirmPayment(db: Db, payment: PaymentRow, ledger: number): Promise<boolean> {
  const rows = await db.query<{ id: string }>(
    `update payments
       set status = 'confirmed', ledger = $2::bigint, confirmed_at = coalesce(confirmed_at, now())
     where id = $1::uuid
       and status in ('prepared', 'submitted', 'confirmed')
       and purpose = $3 and asset_code = $4 and amount = $5
       and payer = $6 and destination = $7 and memo_hash = $8
       and reference_type = $9 and reference_id = $10
       and (asset_issuer is not distinct from $11)
     returning id`,
    [
      payment.id,
      ledger,
      payment.purpose,
      payment.asset,
      payment.amount,
      payment.payer,
      payment.destination,
      payment.memoHash,
      payment.referenceType,
      payment.referenceId,
      payment.assetIssuer,
    ],
  );
  return rows.length > 0;
}

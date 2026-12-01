import "server-only";

import { randomUUID } from "node:crypto";

import type { Proposal } from "@/domain/questions/proposal";

import type { Db } from "./sql";

export type StoredProposal = {
  id: string;
  requester: string;
  proposal: Proposal;
  proposalHash: string;
  status: "submitted" | "accepted" | "rejected";
  reviewNote: string | null;
  questionId: string | null;
};

type Row = { id: string; requester: string; proposal: Proposal; proposal_hash: string; status: StoredProposal["status"]; review_note: string | null; question_id: string | null };
const COLUMNS = "id, requester, proposal, proposal_hash, status, review_note, question_id";
const from = (r: Row): StoredProposal => ({ id: r.id, requester: r.requester, proposal: r.proposal, proposalHash: r.proposal_hash, status: r.status, reviewNote: r.review_note, questionId: r.question_id });

/** Guarda la propuesta con sus bytes canónicos y la firma. Idempotente por hash: reenviar lo mismo devuelve lo guardado. */
export async function insertProposal(
  db: Db,
  input: { proposal: Proposal; bytes: Uint8Array; hash: string; signature: string },
): Promise<{ stored: StoredProposal; created: boolean }> {
  const id = randomUUID();
  const inserted = await db.query<{ id: string }>(
    `insert into question_proposals (id, requester, proposal, proposal_bytes, proposal_hash, signature, status)
     values ($1::uuid, $2, $3::jsonb, $4::bytea, $5, $6, 'submitted')
     on conflict (proposal_hash) do nothing returning id`,
    // Objeto, no texto: postgres.js serializa los parámetros jsonb con JSON.stringify.
    [id, input.proposal.requester, input.proposal, input.bytes, input.hash, input.signature],
  );
  const [row] = await db.query<Row>(`select ${COLUMNS} from question_proposals where proposal_hash = $1`, [input.hash]);
  if (!row) throw new Error("no se pudo guardar la propuesta");
  return { stored: from(row), created: inserted.length > 0 };
}

/** Cuántas propuestas sin revisar tiene un taker (límite anti-abuso). */
export async function countOpenProposals(db: Db, requester: string): Promise<number> {
  const [row] = await db.query<{ n: unknown }>(`select count(*) as n from question_proposals where requester = $1 and status = 'submitted'`, [requester]);
  return Number(row?.n ?? 0);
}

export async function listProposals(db: Db, status?: StoredProposal["status"]): Promise<StoredProposal[]> {
  const rows = await db.query<Row>(
    `select ${COLUMNS} from question_proposals where ($1::text is null or status = $1) order by created_at asc`,
    [status ?? null],
  );
  return rows.map(from);
}

export async function getProposal(db: Db, id: string): Promise<StoredProposal | null> {
  const [row] = await db.query<Row>(`select ${COLUMNS} from question_proposals where id = $1::uuid`, [id]);
  return row ? from(row) : null;
}

/** Revisión del curador: solo pasa de `submitted` a `accepted`/`rejected`, y no se reabre. */
export async function reviewProposal(db: Db, id: string, status: "accepted" | "rejected", note: string, questionId?: string): Promise<StoredProposal> {
  const rows = await db.query<Row>(
    `update question_proposals set status = $2, review_note = $3, question_id = $4::uuid
     where id = $1::uuid and status = 'submitted' returning ${COLUMNS}`,
    [id, status, note, questionId ?? null],
  );
  if (!rows[0]) throw new Error(`la propuesta ${id} no existe o ya fue revisada`);
  return from(rows[0]);
}

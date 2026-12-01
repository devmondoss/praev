import "server-only";

import { randomUUID } from "node:crypto";

import { sha256Hex } from "@/lib/hash";

import type { Db } from "./sql";

export type NewEvidence = {
  questionId: string;
  /** `forecast`: respalda el ancla que ven los makers; `resolution`: respalda el resultado. */
  purpose?: "forecast" | "resolution";
  sourceUrl: string;
  sourceLabel: string;
  retrievedAt: number;
  mime: string;
  bytes: Uint8Array;
  metadata?: Record<string, unknown>;
};

/**
 * Guarda los bytes EXACTOS de la fuente que respaldan una resolución. Postgres
 * recalcula el SHA-256 (CHECK), así que no se puede guardar un hash que no
 * corresponda. Idempotente por (pregunta, hash).
 */
export async function insertResolutionEvidence(db: Db, input: NewEvidence): Promise<{ id: string; contentHash: string }> {
  const contentHash = await sha256Hex(input.bytes);
  const purpose = input.purpose ?? "resolution";
  const [existing] = await db.query<{ id: string }>(
    `select id from evidence where question_id = $1::uuid and purpose = $2 and content_hash = $3`,
    [input.questionId, purpose, contentHash],
  );
  if (existing) return { id: existing.id, contentHash };
  const id = randomUUID();
  await db.query(
    `insert into evidence (id, question_id, purpose, source_url, source_label, retrieved_at, mime, content_hash, content_bytes, metadata)
     values ($1::uuid, $2::uuid, $10, $3, $4, $5::bigint, $6, $7, $8::bytea, $9::jsonb)`,
    [id, input.questionId, input.sourceUrl, input.sourceLabel, input.retrievedAt, input.mime, contentHash, input.bytes, input.metadata ?? {}, purpose],
  );
  return { id, contentHash };
}

/** Guarda el manifest antes de enviar la tx, para que su hash siempre se pueda abrir. */
export async function insertResolutionPayload(
  db: Db,
  input: { questionId: string; evidenceHash: string; bytes: Uint8Array },
): Promise<void> {
  await db.query(
    `insert into resolution_payloads (question_id, evidence_hash, manifest_bytes)
     values ($1::uuid, $2, $3::bytea) on conflict do nothing`,
    [input.questionId, input.evidenceHash, input.bytes],
  );
}

export async function getResolutionPayload(
  db: Db,
  questionId: string,
  evidenceHash: string,
): Promise<Uint8Array | null> {
  const [row] = await db.query<{ manifest_bytes: unknown }>(
    `select manifest_bytes from resolution_payloads where question_id = $1::uuid and evidence_hash = $2`,
    [questionId, evidenceHash],
  );
  return row ? new Uint8Array(row.manifest_bytes as Uint8Array) : null;
}

/** Preguntas OPEN cuya ventana de resolución ya abrió (según el reloj del ledger) y sin resolución. */
export async function listResolvable(
  db: Db,
  deploymentId: string,
  ledgerTime: number,
  subcategory?: string,
): Promise<string[]> {
  const rows = await db.query<{ id: string }>(
    `select q.id from questions q
     where q.deployment_id = $1::uuid and q.status = 'OPEN' and q.resolve_after <= $2::bigint
       and ($3::text is null or q.subcategory = $3)
       and not exists (select 1 from resolutions r where r.question_id = q.id)
     order by q.resolve_after, q.id`,
    [deploymentId, ledgerTime, subcategory ?? null],
  );
  return rows.map((r) => r.id);
}

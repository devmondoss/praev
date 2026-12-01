import "server-only";

import type { Db } from "./sql";

export type Baseline = {
  questionId: string;
  probabilityBps: number;
  method: string;
  sampleSize: number;
  fixedAt: number;
};

/**
 * Fija el ancla de una pregunta (HU-46). Se fija una sola vez, antes del
 * cierre: si ya existe y es distinta falla en vez de reescribirla.
 */
export async function setBaseline(db: Db, baseline: Baseline & { evidenceId?: string | null }): Promise<void> {
  const [existing] = await db.query<{ probability_bps: number; method: string; sample_size: number }>(
    `select probability_bps, method, sample_size from baselines where question_id = $1::uuid`,
    [baseline.questionId],
  );
  if (existing) {
    if (
      existing.probability_bps !== baseline.probabilityBps ||
      existing.method !== baseline.method ||
      existing.sample_size !== baseline.sampleSize
    ) {
      throw new Error(`la pregunta ${baseline.questionId} ya tiene un ancla distinta; no se reescribe`);
    }
    return;
  }
  await db.query(
    `insert into baselines (question_id, probability_bps, method, sample_size, fixed_at, evidence_id)
     values ($1::uuid, $2::integer, $3, $4::integer, $5::bigint, $6)`,
    [
      baseline.questionId,
      baseline.probabilityBps,
      baseline.method,
      baseline.sampleSize,
      baseline.fixedAt,
      baseline.evidenceId ?? null,
    ],
  );
}

export async function getBaseline(db: Db, questionId: string): Promise<Baseline | null> {
  const [row] = await db.query<{ probability_bps: number; method: string; sample_size: number; fixed_at: unknown }>(
    `select probability_bps, method, sample_size, fixed_at from baselines where question_id = $1::uuid`,
    [questionId],
  );
  return row
    ? {
        questionId,
        probabilityBps: row.probability_bps,
        method: row.method,
        sampleSize: row.sample_size,
        fixedAt: Number(row.fixed_at),
      }
    : null;
}

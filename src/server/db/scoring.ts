import "server-only";

import type { ScoredThesis } from "@/domain/reputation/metrics";

import { type Db } from "./sql";

type Row = {
  question_id: string;
  address: string;
  probability_bps: number;
  outcome: unknown;
  mode: "LIVE" | "DEMO";
  category: string;
  baseline_bps: number | null;
  kind: "human" | "agent";
};

/**
 * Tesis puntuables: de cada maker, la ÚLTIMA versión sellada en la cadena y con payload
 * guardado, en preguntas resueltas con outcome 0/1. INVALID, CANCELLED, pendientes y
 * compromisos sin tesis revelada no puntúan. Todo se deriva de `forecasts`,
 * `thesis_payloads`, `resolutions` y `baselines`: no hay tabla de score.
 */
export async function listScoredTheses(db: Db, deploymentId: string, address?: string): Promise<ScoredThesis[]> {
  const rows = await db.query<Row>(
    `select distinct on (f.question_id, f.address)
       f.question_id, f.address, t.probability_bps, r.outcome, q.mode, q.category, b.probability_bps as baseline_bps,
       (convert_from(t.payload_bytes, 'UTF8')::jsonb ->> 'kind') as kind
     from forecasts f
     join thesis_payloads t on t.question_id = f.question_id and t.address = f.address and t.seq = f.seq and t.commitment = f.commitment
     join questions q on q.id = f.question_id
     join resolutions r on r.question_id = f.question_id and r.outcome in (0, 1)
     left join baselines b on b.question_id = f.question_id
     where q.deployment_id = $1::uuid and ($2::text is null or f.address = $2)
     order by f.question_id, f.address, f.seq desc`,
    [deploymentId, address ?? null],
  );
  return rows.map((r) => ({
    questionId: r.question_id,
    address: r.address,
    kind: r.kind,
    mode: r.mode,
    category: r.category,
    probabilityBps: r.probability_bps,
    baselineBps: r.baseline_bps,
    outcome: Number(r.outcome) === 1 ? 1 : 0,
  }));
}

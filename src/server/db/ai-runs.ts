import "server-only";

import { randomUUID } from "node:crypto";

import type { Db } from "./sql";

export type AiRunKind = "brief" | "forecast";
export type AiRunStatus = "brief" | "forecast" | "abstain" | "error";

export type AiRun = {
  id: string;
  questionId: string;
  kind: AiRunKind;
  model: string;
  provider: string | null;
  promptVersion: string;
  adapterVersion: string;
  cutoff: number;
  inputTokens: number | null;
  outputTokens: number | null;
  status: AiRunStatus;
  published: boolean;
  output: Record<string, unknown> | null;
};

type Row = {
  id: string;
  question_id: string;
  kind: AiRunKind;
  model: string;
  provider: string | null;
  prompt_version: string;
  adapter_version: string;
  cutoff: unknown;
  input_tokens: number | null;
  output_tokens: number | null;
  status: AiRunStatus;
  published: boolean;
  output: Record<string, unknown> | null;
};
const COLUMNS = "id, question_id, kind, model, provider, prompt_version, adapter_version, cutoff, input_tokens, output_tokens, status, published, output";
const from = (r: Row): AiRun => ({
  id: r.id,
  questionId: r.question_id,
  kind: r.kind,
  model: r.model,
  provider: r.provider,
  promptVersion: r.prompt_version,
  adapterVersion: r.adapter_version,
  cutoff: Number(r.cutoff),
  inputTokens: r.input_tokens,
  outputTokens: r.output_tokens,
  status: r.status,
  published: r.published,
  output: r.output,
});

/** Registra una corrida: modelo y proveedor que realmente respondieron, versión del prompt y corte. Sin cadena de pensamiento ni prompts. */
export async function insertAiRun(db: Db, run: Omit<AiRun, "id" | "published">): Promise<AiRun> {
  const id = randomUUID();
  await db.query(
    `insert into ai_runs (id, question_id, kind, model, provider, prompt_version, adapter_version, cutoff, input_tokens, output_tokens, status, published, output)
     values ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8::bigint, $9::integer, $10::integer, $11, false, $12::jsonb)`,
    // Objeto, no texto: postgres.js serializa los parámetros jsonb con JSON.stringify.
    [id, run.questionId, run.kind, run.model, run.provider, run.promptVersion, run.adapterVersion, run.cutoff, run.inputTokens, run.outputTokens, run.status, run.output],
  );
  const stored = await getAiRun(db, id);
  if (!stored) throw new Error("no se pudo guardar la corrida");
  return stored;
}

export async function getAiRun(db: Db, id: string): Promise<AiRun | null> {
  const [row] = await db.query<Row>(`select ${COLUMNS} from ai_runs where id = $1::uuid`, [id]);
  return row ? from(row) : null;
}

/** El operador publica una corrida ya revisada. Solo `brief` y `forecast` válidos se publican; se hace una vez. */
export async function publishAiRun(db: Db, id: string): Promise<AiRun> {
  const rows = await db.query<Row>(
    `update ai_runs set published = true where id = $1::uuid and published = false and status in ('brief', 'forecast') returning ${COLUMNS}`,
    [id],
  );
  if (!rows[0]) throw new Error(`la corrida ${id} no existe, ya está publicada o no es publicable`);
  return from(rows[0]);
}

/** El brief publicado más reciente de una pregunta (el que ven todos los makers). */
export async function getPublishedBrief(db: Db, questionId: string): Promise<AiRun | null> {
  const [row] = await db.query<Row>(
    `select ${COLUMNS} from ai_runs where question_id = $1::uuid and kind = 'brief' and published = true order by created_at desc limit 1`,
    [questionId],
  );
  return row ? from(row) : null;
}

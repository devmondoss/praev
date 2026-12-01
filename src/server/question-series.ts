import "server-only";

import type { QuestionSpec } from "@/domain/questions/spec";
import { fxSeries, type QuestionSeries, rainSeries } from "@/lib/series";
import type { Db } from "./db/sql";

/** Serie para el gráfico del detalle, a partir de la evidencia `forecast` ya guardada (sin red). */
export async function loadQuestionSeries(db: Db, spec: QuestionSpec): Promise<QuestionSeries | null> {
  if (spec.mode === "DEMO") return null;
  const rows = await db.query<{ content_bytes: Uint8Array | null }>(
    `select content_bytes from evidence where question_id = $1::uuid and purpose = 'forecast' and content_bytes is not null order by retrieved_at asc, id asc`,
    [spec.id],
  );
  const chunks = rows.flatMap((r) => (r.content_bytes ? [new Uint8Array(r.content_bytes)] : []));
  if (chunks.length === 0) return null;
  try {
    if (spec.subcategory === "fx_daily") return fxSeries(chunks[chunks.length - 1]!, spec);
    if (spec.subcategory === "precipitation") return rainSeries(chunks, spec);
  } catch {
    return null; // una evidencia ilegible no rompe el detalle: simplemente no hay gráfico
  }
  return null;
}

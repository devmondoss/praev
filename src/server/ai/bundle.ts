import "server-only";

import { parseBcrpSeries } from "@/domain/oracle/adapters/bcrp";
import { parseSenamhi } from "@/domain/oracle/adapters/senamhi";
import type { BundleItem } from "@/domain/ai/schema";
import type { QuestionSpec } from "@/domain/questions/spec";
import { formatScaled } from "@/lib/question-view";
import { PRECIPITATION_SCALE, PRECIPITATION_STATIONS } from "@/domain/questions/templates/precipitation";
import type { Db } from "@/server/db/sql";

/** Tope de caracteres del resumen de cada pieza: la entrada del modelo está acotada. */
const MAX_SUMMARY = 1500;

function summarizeBcrp(bytes: Uint8Array, spec: QuestionSpec): string {
  const series = parseBcrpSeries(bytes, spec.scale).filter((p) => p.value !== null).slice(-20);
  const last = series.at(-1);
  return `Serie ${spec.source.stationOrSeries} (${spec.unit}), últimos ${series.length} días publicados: ${series
    .map((p) => `${p.date} ${formatScaled(p.value as number, spec.scale)}`)
    .join("; ")}.${last ? ` Último dato: ${last.date}.` : ""}`.slice(0, MAX_SUMMARY);
}

function summarizeSenamhi(bytes: Uint8Array, spec: QuestionSpec): string {
  const station = Object.values(PRECIPITATION_STATIONS).find((s) => spec.source.stationOrSeries.startsWith(s.wigos));
  if (!station) return "estación desconocida";
  const hours = parseSenamhi(bytes, { stationId: station.wigos, variable: station.variable, scale: PRECIPITATION_SCALE });
  const byDay = new Map<string, { mm10: number; n: number }>();
  for (const h of hours) {
    const day = new Date((h.start - 5 * 3600) * 1000).toISOString().slice(0, 10); // día de Lima
    const cur = byDay.get(day) ?? { mm10: 0, n: 0 };
    cur.mm10 += h.value ?? 0;
    cur.n += 1;
    byDay.set(day, cur);
  }
  const days = [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-21);
  return `Lluvia diaria en ${station.label} (mm, horas publicadas), últimos ${days.length} días: ${days
    .map(([d, v]) => `${d} ${formatScaled(v.mm10, 10)} (${v.n} h)`)
    .join("; ")}.`.slice(0, MAX_SUMMARY);
}

/**
 * Evidencia admitida de una pregunta: lo guardado como `forecast` en `evidence` (los datos de la
 * fuente oficial que respaldan el ancla), con resumen acotado y su fecha de publicación.
 * Solo entran piezas con fecha ≤ al corte; nada se navega ni se descarga aquí.
 */
export async function buildBundle(db: Db, spec: QuestionSpec, cutoff: number): Promise<BundleItem[]> {
  const rows = await db.query<{ id: string; source_label: string; retrieved_at: unknown; content_bytes: Uint8Array | null }>(
    `select id, source_label, retrieved_at, content_bytes from evidence
     where question_id = $1::uuid and purpose = 'forecast' and content_bytes is not null
     order by retrieved_at asc, id asc`,
    [spec.id],
  );
  const items: BundleItem[] = [];
  for (const row of rows) {
    const publishedAt = Number(row.retrieved_at);
    if (publishedAt > cutoff || !row.content_bytes) continue;
    const bytes = new Uint8Array(row.content_bytes);
    let summary: string;
    try {
      summary =
        spec.mode === "DEMO"
          ? new TextDecoder().decode(bytes).slice(0, MAX_SUMMARY)
          : spec.subcategory === "fx_daily" ? summarizeBcrp(bytes, spec) : spec.subcategory === "precipitation" ? summarizeSenamhi(bytes, spec) : "";
    } catch {
      continue; // una pieza ilegible no entra
    }
    if (summary) items.push({ evidenceId: row.id, label: row.source_label, publishedAt, summary });
  }
  return items;
}

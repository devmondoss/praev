import "server-only";

import { parseBcrpSeries } from "@/domain/oracle/adapters/bcrp";
import type { QuestionSpec } from "@/domain/questions/spec";
import { FX_SOURCES } from "@/domain/questions/templates/fx-daily";
import { localDate } from "@/server/oracle/fetchers";
import { fetchAllowlisted } from "@/server/oracle/fetchers";
import type { Db } from "@/server/db/sql";

/** Instante (Unix, s) de la medianoche local de Lima de una fecha `YYYY-MM-DD`. Lima no usa horario de verano. */
export const limaMidnight = (date: string): number => Date.parse(`${date}T00:00:00-05:00`) / 1000;

/** ¿Ya hay una pregunta LIVE publicada (no borrador) de esa subcategoría y periodo? */
export async function liveQuestionExists(
  db: Db,
  deploymentId: string,
  subcategory: "fx_daily" | "precipitation",
  observationStart: number,
): Promise<boolean> {
  const rows = await db.query<{ id: string }>(
    `select id from questions
     where deployment_id = $1::uuid and mode = 'LIVE' and subcategory = $2 and country = 'PE'
       and observation_start = $3::bigint and status <> 'DRAFT'
     limit 1`,
    [deploymentId, subcategory, observationStart],
  );
  return rows.length > 0;
}

/** Último valor publicado de la serie del BCRP (en la escala de la fuente), mirando los últimos 14 días. */
export async function latestPublishedFx(
  now: number,
  fetchBytes: (url: string) => Promise<{ bytes: Uint8Array; mime: string }> = fetchAllowlisted,
): Promise<{ date: string; scaled: number; scale: number }> {
  const source = FX_SOURCES["PE"]!;
  const from = localDate(now - 14 * 86_400, source.timezone);
  const to = localDate(now, source.timezone);
  const { bytes } = await fetchBytes(`${source.url}/${from}/${to}`);
  const published = parseBcrpSeries(bytes, source.scale).filter((p): p is { date: string; value: number } => p.value !== null);
  const last = published.at(-1);
  if (!last) throw new Error("el BCRP no devolvió ningún dato publicado en los últimos 14 días");
  return { date: last.date, scaled: last.value, scale: source.scale };
}

export type SpecWithTimes = Pick<QuestionSpec, "closesAt" | "observationStart">;

import "server-only";

import { parseBcrpSeries } from "@/domain/oracle/adapters/bcrp";
import { parseSenamhi } from "@/domain/oracle/adapters/senamhi";
import { type Anchor, anchorFxDaily, anchorPrecipitation } from "@/domain/questions/anchor";
import { PRECIPITATION_SCALE, PRECIPITATION_STATIONS } from "@/domain/questions/templates/precipitation";
import type { QuestionSpec } from "@/domain/questions/spec";
import { setBaseline } from "@/server/db/baselines";
import { insertResolutionEvidence } from "@/server/db/resolution";
import type { Db } from "@/server/db/sql";
import { fetchAllowlisted, localDate, senamhiUrl } from "@/server/oracle/fetchers";

export type AnchorPlan = {
  anchor: Anchor;
  /** Bytes exactos de cada respuesta que respalda el ancla (el primero se enlaza en `baselines`). */
  evidence: { url: string; bytes: Uint8Array; mime: string; retrievedAt: number }[];
};

/** Historial que se pide a SENAMHI: 150 días en tramos de 40 (≤ 960 horas, bajo el límite de 1000 por respuesta). */
const RAIN_HISTORY_DAYS = 150;
const RAIN_CHUNK_DAYS = 40;

/** Días de historial que se piden a la fuente (cubre 250 días hábiles con margen). */
const HISTORY_DAYS = 400;

/**
 * Calcula el ancla de una pregunta ANTES de publicarla (HU-46). DEMO usa el
 * control de 5000 bps; `fx_daily` LIVE de Perú usa la serie histórica del BCRP.
 * Si la fuente no responde, falla: no se publica una pregunta sin su ancla.
 */
export async function planAnchor(
  spec: QuestionSpec,
  ctx: { now: () => number; fetchBytes?: (url: string) => Promise<{ bytes: Uint8Array; mime: string }> },
): Promise<AnchorPlan> {
  if (spec.mode === "DEMO") {
    return { anchor: { probabilityBps: 5000, method: "control", sampleSize: 0, horizon: 0, base: null, requiredChange: null }, evidence: [] };
  }
  if (spec.subcategory === "precipitation" && spec.source.name === "SENAMHI") return planRainAnchor(spec, ctx);
  if (spec.subcategory !== "fx_daily" || spec.country !== "PE") {
    throw new Error(`sin método de ancla para ${spec.subcategory} (${spec.country})`);
  }
  const observedDate = localDate(spec.observationStart, spec.timezone);
  const today = localDate(ctx.now(), spec.timezone);
  const from = localDate(ctx.now() - HISTORY_DAYS * 86_400, spec.timezone);
  const url = `${spec.source.url.replace(/\/$/, "")}/${from}/${today}`;
  const { bytes, mime } = await (ctx.fetchBytes ?? fetchAllowlisted)(url);
  const anchor = anchorFxDaily({ series: parseBcrpSeries(bytes, spec.scale), thresholdScaled: spec.thresholdScaled, observedDate });
  return { anchor, evidence: [{ url, bytes, mime, retrievedAt: ctx.now() }] };
}

async function planRainAnchor(
  spec: QuestionSpec,
  ctx: { now: () => number; fetchBytes?: (url: string) => Promise<{ bytes: Uint8Array; mime: string }> },
): Promise<AnchorPlan> {
  const station = Object.values(PRECIPITATION_STATIONS).find((s) => spec.source.stationOrSeries.startsWith(s.wigos));
  if (!station) throw new Error(`estación desconocida: ${spec.source.stationOrSeries}`);
  const now = ctx.now();
  const evidence: AnchorPlan["evidence"] = [];
  const hourly = new Map<number, { start: number; end: number; value: number | null }>();
  const chunk = RAIN_CHUNK_DAYS * 86_400;
  for (let start = now - RAIN_HISTORY_DAYS * 86_400; start < now; start += chunk) {
    const url = senamhiUrl(station, start, Math.min(start + chunk, now));
    const { bytes, mime } = await (ctx.fetchBytes ?? fetchAllowlisted)(url);
    evidence.push({ url, bytes, mime, retrievedAt: ctx.now() });
    for (const o of parseSenamhi(bytes, { stationId: station.wigos, variable: station.variable, scale: PRECIPITATION_SCALE })) hourly.set(o.start, o);
  }
  const anchor = anchorPrecipitation({
    observations: [...hourly.values()],
    thresholdScaled: spec.thresholdScaled,
    observationStart: spec.observationStart,
    observationEnd: spec.observationEnd,
  });
  return { anchor, evidence };
}

/** Guarda el ancla y su evidencia. Se fija una sola vez; una distinta se rechaza. */
export async function persistAnchor(db: Db, spec: QuestionSpec, plan: AnchorPlan, now: number): Promise<void> {
  let firstEvidenceId: string | null = null;
  for (const e of plan.evidence) {
    const stored = await insertResolutionEvidence(db, {
      questionId: spec.id,
      purpose: "forecast",
      sourceUrl: e.url,
      sourceLabel: `${spec.source.name} · ${spec.source.stationOrSeries} (historial para el ancla)`,
      retrievedAt: e.retrievedAt,
      mime: e.mime,
      bytes: e.bytes,
    });
    firstEvidenceId ??= stored.id;
  }
  await setBaseline(db, {
    questionId: spec.id,
    probabilityBps: plan.anchor.probabilityBps,
    method: plan.anchor.method,
    sampleSize: plan.anchor.sampleSize,
    fixedAt: now,
    evidenceId: firstEvidenceId,
  });
}

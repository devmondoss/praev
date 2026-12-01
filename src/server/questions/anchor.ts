import "server-only";

import { parseBcrpSeries } from "@/domain/oracle/adapters/bcrp";
import { type Anchor, anchorFxDaily } from "@/domain/questions/anchor";
import type { QuestionSpec } from "@/domain/questions/spec";
import { setBaseline } from "@/server/db/baselines";
import { insertResolutionEvidence } from "@/server/db/resolution";
import type { Db } from "@/server/db/sql";
import { fetchAllowlisted, localDate } from "@/server/oracle/fetchers";

export type AnchorPlan = {
  anchor: Anchor;
  evidence: { url: string; bytes: Uint8Array; mime: string; retrievedAt: number } | null;
};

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
    return { anchor: { probabilityBps: 5000, method: "control", sampleSize: 0, horizon: 0, base: null, requiredChange: null }, evidence: null };
  }
  if (spec.subcategory !== "fx_daily" || spec.country !== "PE") {
    throw new Error(`sin método de ancla para ${spec.subcategory} (${spec.country})`);
  }
  const observedDate = localDate(spec.observationStart, spec.timezone);
  const today = localDate(ctx.now(), spec.timezone);
  const from = localDate(ctx.now() - HISTORY_DAYS * 86_400, spec.timezone);
  const url = `${spec.source.url.replace(/\/$/, "")}/${from}/${today}`;
  const { bytes, mime } = await (ctx.fetchBytes ?? fetchAllowlisted)(url);
  const anchor = anchorFxDaily({ series: parseBcrpSeries(bytes, spec.scale), thresholdScaled: spec.thresholdScaled, observedDate });
  return { anchor, evidence: { url, bytes, mime, retrievedAt: ctx.now() } };
}

/** Guarda el ancla y su evidencia. Se fija una sola vez; una distinta se rechaza. */
export async function persistAnchor(db: Db, spec: QuestionSpec, plan: AnchorPlan, now: number): Promise<void> {
  const stored = plan.evidence
    ? await insertResolutionEvidence(db, {
        questionId: spec.id,
        purpose: "forecast",
        sourceUrl: plan.evidence.url,
        sourceLabel: `${spec.source.name} · ${spec.source.stationOrSeries} (historial para el ancla)`,
        retrievedAt: plan.evidence.retrievedAt,
        mime: plan.evidence.mime,
        bytes: plan.evidence.bytes,
      })
    : null;
  await setBaseline(db, {
    questionId: spec.id,
    probabilityBps: plan.anchor.probabilityBps,
    method: plan.anchor.method,
    sampleSize: plan.anchor.sampleSize,
    fixedAt: now,
    evidenceId: stored?.id ?? null,
  });
}

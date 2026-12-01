import "server-only";

import { type MakerStats, MIN_SAMPLE, statsByMaker } from "@/domain/reputation/metrics";
import { isStellarAccountId } from "@/lib/schemas/stellar";
import { explorerTxUrl } from "@/lib/stellar/deployment";
import { listScoredTheses } from "@/server/db/scoring";
import type { Db } from "@/server/db/sql";

import { ApiError, parseEnum } from "./http";

const label = (s: MakerStats) => ({
  address: s.address,
  kind: s.kind,
  mode: s.mode,
  n: s.n,
  brier: s.brier,
  skill: s.skill,
  hitRate: s.hit.rate,
  hits: s.hit.hits,
  decided: s.hit.decided,
  undecided: s.hit.undecided,
  provisional: s.provisional,
});

/** GET /makers — LIVE y DEMO nunca se mezclan; por defecto solo LIVE. */
export async function listMakersApi(db: Db, deploymentId: string, params: URLSearchParams) {
  const mode = parseEnum(params.get("mode"), ["LIVE", "DEMO"] as const, "mode") ?? "LIVE";
  const stats = statsByMaker(await listScoredTheses(db, deploymentId)).filter((s) => s.mode === mode);
  return { mode, minSample: MIN_SAMPLE, items: stats.map(label) };
}

/** GET /makers/{address} — métricas por modo e historial de tesis puntuadas con su tx. */
export async function getMakerApi(db: Db, deploymentId: string, address: string) {
  if (!isStellarAccountId(address)) throw new ApiError("INVALID_INPUT", "address debe ser una dirección G… válida");
  const scored = await listScoredTheses(db, deploymentId, address);
  const history = await db.query<{ question_id: string; seq: unknown; tx_hash: string; title: string; closes_at: unknown }>(
    `select distinct on (f.question_id) f.question_id, f.seq, f.tx_hash, q.spec ->> 'title' as title, q.closes_at
     from forecasts f join questions q on q.id = f.question_id
     where q.deployment_id = $1::uuid and f.address = $2
     order by f.question_id, f.seq desc`,
    [deploymentId, address],
  );
  const byQuestion = new Map(scored.map((s) => [s.questionId, s]));
  return {
    address,
    minSample: MIN_SAMPLE,
    stats: statsByMaker(scored).map(label),
    history: history
      .map((h) => {
        const s = byQuestion.get(h.question_id);
        return {
          questionId: h.question_id,
          title: h.title,
          closesAt: Number(h.closes_at),
          seq: Number(h.seq),
          explorer: explorerTxUrl(h.tx_hash),
          // Una tesis aún no puntuada (abierta o sin resolver) no muestra ni probabilidad ni resultado.
          scored: s ? { mode: s.mode, probabilityBps: s.probabilityBps, outcome: s.outcome === 1 ? ("YES" as const) : ("NO" as const) } : null,
        };
      })
      .sort((a, b) => b.closesAt - a.closesAt),
  };
}

import "server-only";

import type { RadarQuestion } from "@/lib/radar";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { refreshIfStale } from "@/server/chain/refresh";
import { findDeploymentId } from "@/server/db/deployments";
import { countSealedMakers } from "@/server/db/forecasts";
import { listQuestions } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import { getSyncState } from "@/server/db/sync";
import { getServerEnv } from "@/server/env";

/**
 * Preguntas publicadas del despliegue oficial. Solo lee columnas públicas
 * (spec, estado, tx de creación y conteo de compromisos): nunca `thesis_payloads`.
 */
export async function loadRadar(db: Db): Promise<RadarQuestion[]> {
  const deploymentId = await findDeploymentId(db, DEPLOYMENT);
  if (!deploymentId) return [];
  // El reloj de revelado y los conteos se ponen al día en la propia lectura si están viejos.
  await refreshIfStale(db, deploymentId, { rpcUrl: getServerEnv().STELLAR_RPC_URL });
  const questions = (await listQuestions(db, deploymentId)).filter(
    (q): q is typeof q & { status: RadarQuestion["status"] } => q.status !== "DRAFT" && q.status !== "REVIEW",
  );
  // Sin cursor del indexador el conteo sería un 0 no verificado: se muestra como pendiente.
  const indexed = (await getSyncState(db, deploymentId))?.lastLedger != null;
  const counts = indexed ? await countSealedMakers(db, questions.map((q) => q.id)) : null;
  const outcomes = await loadOutcomes(db, questions.filter((q) => q.status === "RESOLVED" || q.status === "INVALID").map((q) => q.id));
  return questions.map((q) => ({
    id: q.id,
    spec: q.spec,
    status: q.status,
    createdTx: q.createdTx,
    sealedMakers: counts ? (counts.get(q.id) ?? 0) : null,
    outcome: outcomes.get(q.id) ?? null,
  }));
}

const OUTCOME = { 0: "NO", 1: "YES", 2: "INVALID" } as const;

/** Resultado oficial guardado por el indexador (tabla `resolutions`, copia de lo anclado en la cadena). */
async function loadOutcomes(db: Db, questionIds: readonly string[]): Promise<Map<string, RadarQuestion["outcome"]>> {
  const outcomes = new Map<string, RadarQuestion["outcome"]>();
  if (questionIds.length === 0) return outcomes;
  const rows = await db.query<{ question_id: string; outcome: unknown }>(
    `select question_id, outcome from resolutions where question_id::text = any(string_to_array($1::text, ','))`,
    // Texto y no array: postgres.js y PGlite serializan los arrays distinto.
    [questionIds.join(",")],
  );
  for (const row of rows) {
    const code = Number(row.outcome);
    if (code === 0 || code === 1 || code === 2) outcomes.set(row.question_id, OUTCOME[code]);
  }
  return outcomes;
}

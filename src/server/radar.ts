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
  return questions.map((q) => ({
    id: q.id,
    spec: q.spec,
    status: q.status,
    createdTx: q.createdTx,
    sealedMakers: counts ? (counts.get(q.id) ?? 0) : null,
  }));
}

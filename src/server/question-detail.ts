import "server-only";

import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { getQuestionApi, listForecastsApi } from "@/server/api/questions";
import { refreshIfStale } from "@/server/chain/refresh";
import { findDeploymentId } from "@/server/db/deployments";
import type { Db } from "@/server/db/sql";
import { getServerEnv } from "@/server/env";

export type QuestionDetail = Awaited<ReturnType<typeof getQuestionApi>>;
export type ForecastList = Awaited<ReturnType<typeof listForecastsApi>>;

/**
 * Datos de la pantalla de pregunta: la misma capa que la API pública, así la
 * página y los terceros ven exactamente lo mismo (y nada se revela antes del
 * cierre). `null` si el despliegue aún no tiene preguntas.
 */
export async function loadQuestionDetail(
  db: Db,
  rawId: string,
): Promise<{ detail: QuestionDetail; forecasts: ForecastList } | null> {
  const deploymentId = await findDeploymentId(db, DEPLOYMENT);
  if (!deploymentId) return null;
  await refreshIfStale(db, deploymentId, { rpcUrl: getServerEnv().STELLAR_RPC_URL });
  const detail = await getQuestionApi(db, deploymentId, rawId);
  const forecasts = await listForecastsApi(db, deploymentId, rawId, new URLSearchParams({ limit: "50" }));
  return { detail, forecasts };
}

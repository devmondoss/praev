import "server-only";

import { randomUUID } from "node:crypto";

import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { getDb } from "@/server/db/client";
import { refreshIfStale } from "@/server/chain/refresh";
import { findDeploymentId } from "@/server/db/deployments";
import { postgresDb } from "@/server/db/sql";
import { getServerEnv } from "@/server/env";

import { ApiError, errorResponse } from "./http";

/**
 * Ejecuta un handler de lectura con el envelope de error estándar: requestId,
 * sin stack ni SQL en la respuesta y `DB_UNAVAILABLE` retryable si la base cae.
 */
export async function readRoute(
  handler: (ctx: { db: ReturnType<typeof postgresDb>; deploymentId: string; requestId: string }) => Promise<Response>,
): Promise<Response> {
  const requestId = randomUUID();
  try {
    const db = postgresDb(getDb());
    const deploymentId = await findDeploymentId(db, DEPLOYMENT);
    if (!deploymentId) throw new ApiError("QUESTION_NOT_FOUND", "Todavía no hay preguntas publicadas.");
    await refreshIfStale(db, deploymentId, { rpcUrl: getServerEnv().STELLAR_RPC_URL });
    return await handler({ db, deploymentId, requestId });
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

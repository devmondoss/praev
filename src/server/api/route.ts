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

const MAX_BODY_BYTES = 16 * 1024;

/** Lee un cuerpo JSON acotado: más de 16 KB es 413 y un JSON roto, 400. */
export async function readJsonBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    throw new ApiError("PAYLOAD_TOO_LARGE", "El cuerpo supera el máximo permitido.");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError("INVALID_INPUT", "El cuerpo no es JSON válido.");
  }
}

/**
 * Como `readRoute` pero sin refrescar el indexador antes: las escrituras de
 * usuario son preparación y envío de tx, no lecturas de proyección.
 */
export async function writeRoute(
  handler: (ctx: { db: ReturnType<typeof postgresDb>; deploymentId: string; requestId: string }) => Promise<Response>,
): Promise<Response> {
  const requestId = randomUUID();
  try {
    const db = postgresDb(getDb());
    const deploymentId = await findDeploymentId(db, DEPLOYMENT);
    if (!deploymentId) throw new ApiError("QUESTION_NOT_FOUND", "Todavía no hay preguntas publicadas.");
    return await handler({ db, deploymentId, requestId });
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

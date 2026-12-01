import "server-only";

import { rpc } from "@stellar/stellar-sdk";

import { DEPLOYMENT } from "@/lib/stellar/deployment";
import type { Db } from "@/server/db/sql";
import { Client } from "@/server/stellar/bindings";

import { type IndexerPorts, runIndexer } from "./indexer";

/**
 * Reconcilia bajo demanda cuando el último indexado es viejo: así el reloj de
 * revelado y los conteos avanzan aunque nadie corra `chain:reconcile` ni haya un
 * cron. Quien reclama la actualización con un UPDATE condicional es el único que
 * la ejecuta (sin carreras entre peticiones); los demás leen lo que haya. Un
 * fallo del RPC nunca rompe una lectura: se registra y se sirve lo indexado.
 */
export async function refreshIfStale(
  db: Db,
  deploymentId: string,
  opts: { rpcUrl: string; maxAgeSeconds?: number; timeoutMs?: number; source?: IndexerPorts["source"] },
): Promise<"refreshed" | "fresh" | "skipped" | "failed"> {
  const maxAge = opts.maxAgeSeconds ?? 15;
  const claimed = await db.query<{ deployment_id: string }>(
    `update sync_state set updated_at = now()
     where deployment_id = $1::uuid and updated_at < now() - make_interval(secs => $2::integer)
     returning deployment_id`,
    [deploymentId, maxAge],
  );
  if (claimed.length === 0) {
    const [exists] = await db.query<{ n: unknown }>(`select count(*) as n from sync_state where deployment_id = $1::uuid`, [deploymentId]);
    // Sin fila todavía: nadie ha indexado nunca; la primera pasada la hace el script o la siguiente lectura.
    return Number(exists?.n ?? 0) === 0 ? "skipped" : "fresh";
  }
  try {
    const run = runIndexer({
      db,
      deploymentId,
      contractId: DEPLOYMENT.contractId,
      deployLedger: DEPLOYMENT.deployLedger,
      source: opts.source ?? new rpc.Server(opts.rpcUrl),
      parser: new Client({ contractId: DEPLOYMENT.contractId, networkPassphrase: DEPLOYMENT.networkPassphrase, rpcUrl: opts.rpcUrl }),
    });
    await Promise.race([
      run,
      new Promise((_, reject) => setTimeout(() => reject(new Error("tiempo agotado al reconciliar")), opts.timeoutMs ?? 6000)),
    ]);
    return "refreshed";
  } catch (error) {
    console.error("refresh: no se pudo reconciliar", error instanceof Error ? error.message : error);
    return "failed";
  }
}

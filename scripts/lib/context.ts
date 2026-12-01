/**
 * Contexto común de los scripts del operador: entorno validado, base de datos,
 * despliegue y cliente RPC. Falla con un mensaje claro si falta algo.
 */
import { loadEnvConfig } from "@next/env";
import { rpc } from "@stellar/stellar-sdk";
import postgres from "postgres";

import { parseServerEnv, type ServerEnv } from "@/lib/env";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ensureDeployment } from "@/server/db/deployments";
import { type Db, postgresDb } from "@/server/db/sql";

export type ScriptContext = {
  env: ServerEnv;
  sql: postgres.Sql;
  db: Db;
  deploymentId: string;
  server: rpc.Server;
  resolver: string;
  now: () => number;
};

export async function openContext(): Promise<ScriptContext> {
  loadEnvConfig(process.cwd());
  const env = parseServerEnv(process.env);
  const url = env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;
  if (!url) throw new Error("falta DATABASE_URL");
  if (!env.PRAEV_RESOLVER_ADDRESS) throw new Error("falta PRAEV_RESOLVER_ADDRESS");
  if (env.PRAEV_CURATOR_ADDRESS && env.PRAEV_CURATOR_ADDRESS !== DEPLOYMENT.curator) {
    throw new Error("PRAEV_CURATOR_ADDRESS no coincide con el curador de deployment.json");
  }
  const local = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
  const sql = postgres(url, { max: 1, ssl: local ? false : "require", onnotice: () => {} });
  const db = postgresDb(sql);
  const deploymentId = await ensureDeployment(db, DEPLOYMENT);
  return {
    env,
    sql,
    db,
    deploymentId,
    server: new rpc.Server(env.STELLAR_RPC_URL),
    resolver: env.PRAEV_RESOLVER_ADDRESS,
    now: () => Math.floor(Date.now() / 1000),
  };
}

/** Ejecuta `main` y sale con código ≠ 0 ante cualquier error. */
export function run(main: () => Promise<void>): void {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}

/** Reconcilia la base con la cadena (mismo código que `npm run chain:reconcile`). */
export async function reconcile(ctx: ScriptContext) {
  const { DEPLOYMENT } = await import("@/lib/stellar/deployment");
  const { runIndexer } = await import("@/server/chain/indexer");
  const { Client } = await import("@/server/stellar/bindings");
  return runIndexer({
    db: ctx.db,
    deploymentId: ctx.deploymentId,
    contractId: DEPLOYMENT.contractId,
    deployLedger: DEPLOYMENT.deployLedger,
    source: ctx.server,
    parser: new Client({
      contractId: DEPLOYMENT.contractId,
      networkPassphrase: DEPLOYMENT.networkPassphrase,
      rpcUrl: ctx.env.STELLAR_RPC_URL,
    }),
  });
}

/**
 * Reconcilia la base con la cadena (HU-19):  npm run chain:reconcile [-- --full]
 * Lee los eventos del contrato con el cursor real de `getEvents`, los proyecta
 * (preguntas, tesis selladas, resoluciones) y deja listo el reloj de revelado.
 * `getEvents` solo retiene ≈7 días: correr al menos una vez al día.
 */
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { IndexerGapError, runIndexer } from "@/server/chain/indexer";
import { Client } from "@/server/stellar/bindings";

import { openContext, run } from "./lib/context";

run(async () => {
  const ctx = await openContext();
  try {
    const parser = new Client({
      contractId: DEPLOYMENT.contractId,
      networkPassphrase: DEPLOYMENT.networkPassphrase,
      rpcUrl: ctx.env.STELLAR_RPC_URL,
    });
    const report = await runIndexer({
      db: ctx.db,
      deploymentId: ctx.deploymentId,
      contractId: DEPLOYMENT.contractId,
      deployLedger: DEPLOYMENT.deployLedger,
      source: ctx.server,
      parser,
      full: process.argv.includes("--full"),
    }).catch((error: unknown) => {
      if (error instanceof IndexerGapError) {
        console.error(`GAP: ${error.message}`);
        process.exit(2);
      }
      throw error;
    });
    console.log(JSON.stringify(report, null, 2));
    if (report.conflicts.length > 0) {
      console.error(`${report.conflicts.length} conflicto(s): revisar a mano, no se avanzó el cursor`);
      process.exit(3);
    }
  } finally {
    await ctx.sql.end();
  }
});

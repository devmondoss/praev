import "server-only";

import { refreshIfStale } from "@/server/chain/refresh";
import { getServerEnv } from "@/server/env";
import { rpcPrepareChain } from "@/server/stellar/prepare-chain";

import type { PreparePorts } from "./prepare";
import type { Db } from "@/server/db/sql";

/** Puertos reales de las rutas de escritura: RPC de testnet y reconciliación forzada tras confirmar. */
export function preparePorts(db: Db, deploymentId: string): PreparePorts {
  const { STELLAR_RPC_URL } = getServerEnv();
  return {
    db,
    deploymentId,
    chain: rpcPrepareChain(STELLAR_RPC_URL),
    now: () => Math.floor(Date.now() / 1000),
    afterConfirm: async () => {
      await refreshIfStale(db, deploymentId, { rpcUrl: STELLAR_RPC_URL, maxAgeSeconds: 0 });
    },
  };
}

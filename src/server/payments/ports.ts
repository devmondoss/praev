import "server-only";

import { getServerEnv } from "@/server/env";
import type { Db } from "@/server/db/sql";
import { horizonPaymentChain } from "@/server/stellar/horizon-payments";

import type { PaymentPorts } from "./service";

/** Puertos reales: Horizon testnet y la tesorería pública, si está configurada. */
export function paymentPorts(db: Db, deploymentId: string): PaymentPorts {
  const env = getServerEnv();
  return {
    db,
    deploymentId,
    now: () => Math.floor(Date.now() / 1000),
    treasury: env.PRAEV_TREASURY_ADDRESS ?? null,
    chain: horizonPaymentChain(env.STELLAR_HORIZON_URL),
  };
}

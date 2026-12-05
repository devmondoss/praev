import "server-only";

import { getServerEnv } from "@/server/env";
import { horizonPaymentChain, submitSignedTransaction } from "@/server/stellar/horizon-payments";

import type { FaucetPorts } from "./service";

/** Puertos reales: Horizon testnet y la semilla del faucet, si está configurada. */
export function faucetPorts(): FaucetPorts {
  const env = getServerEnv();
  const chain = horizonPaymentChain(env.STELLAR_HORIZON_URL);
  return {
    secret: env.PRAEV_FAUCET_SECRET ?? null,
    inspect: (address) => chain.inspect(address),
    submit: (xdr) => submitSignedTransaction(env.STELLAR_HORIZON_URL, xdr),
    now: () => Math.floor(Date.now() / 1000),
  };
}

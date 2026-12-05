import "server-only";

import { Account, Asset, Keypair, Operation, TransactionBuilder } from "@stellar/stellar-sdk";

import { FAUCET_GRANT, faucetCanPay, faucetPlan } from "@/domain/faucet";
import { TESTNET_PASSPHRASE } from "@/lib/env";
import { isStellarAccountId } from "@/lib/schemas/stellar";
import { explorerTxUrl } from "@/lib/stellar/deployment";
import { ApiError } from "@/server/api/http";
import type { AccountView } from "@/server/stellar/horizon-payments";
import { PAYMENT_TX_FEE } from "@/server/stellar/payment-tx";

export type FaucetSubmit =
  | { state: "success"; ledger: number; hash: string; envelopeXdr: string }
  | { state: "failed"; code: string }
  | { state: "pending" };

export type FaucetPorts = {
  /** Semilla de la cuenta del faucet (solo servidor). `null` = faucet apagado. */
  secret: string | null;
  inspect(address: string): Promise<AccountView | null>;
  submit(signedXdr: string): Promise<FaucetSubmit>;
  now(): number;
};

export type FaucetResult =
  | { state: "sent"; amount: string; txHash: string; explorer: string }
  | { state: "enough"; amount: string };

/**
 * Envía la dotación a una cuenta de testnet que la necesita. Sin base de datos: la regla se lee
 * de la red (la cuenta no existe o tiene menos de la dotación), así que repetir la petición no
 * regala más. La semilla nunca sale de aquí ni entra en un mensaje de error.
 */
export async function claimFaucet(ports: FaucetPorts, body: unknown): Promise<FaucetResult> {
  const address = (body as { address?: unknown } | null)?.address;
  if (typeof address !== "string" || !isStellarAccountId(address)) {
    throw new ApiError("INVALID_INPUT", "address debe ser una cuenta Stellar (G…) válida.");
  }
  if (!ports.secret) {
    throw new ApiError("FAUCET_UNAVAILABLE", "El faucet de praev no está activo. Usa Friendbot para pedir XLM de prueba.");
  }
  const faucet = Keypair.fromSecret(ports.secret);
  if (address === faucet.publicKey()) throw new ApiError("INVALID_INPUT", "Esa es la cuenta del faucet.");

  const target = await ports.inspect(address);
  const plan = faucetPlan(target?.native);
  if (plan === "enough") return { state: "enough", amount: FAUCET_GRANT };

  const source = await ports.inspect(faucet.publicKey());
  if (!source || !faucetCanPay(source.native)) {
    throw new ApiError("FAUCET_UNAVAILABLE", "El faucet de praev se quedó sin fondos por ahora. Usa Friendbot.");
  }

  const tx = new TransactionBuilder(new Account(faucet.publicKey(), source.sequence), {
    fee: PAYMENT_TX_FEE,
    networkPassphrase: TESTNET_PASSPHRASE,
    timebounds: { minTime: 0, maxTime: ports.now() + 60 },
  })
    .addOperation(
      plan === "create"
        ? Operation.createAccount({ destination: address, startingBalance: FAUCET_GRANT })
        : Operation.payment({ destination: address, asset: Asset.native(), amount: FAUCET_GRANT }),
    )
    .build();
  tx.sign(faucet);

  const sent = await ports.submit(tx.toEnvelope().toXDR("base64"));
  if (sent.state === "pending") throw new ApiError("HORIZON_UNAVAILABLE", "Horizon testnet no confirmó el envío. Reintenta en unos segundos.");
  if (sent.state === "failed") throw new ApiError("INTERNAL_ERROR", "La red rechazó el envío del faucet.");
  return { state: "sent", amount: FAUCET_GRANT, txHash: sent.hash, explorer: explorerTxUrl(sent.hash) };
}

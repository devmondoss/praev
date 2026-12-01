import "server-only";

import type { rpc } from "@stellar/stellar-sdk";
import type { AssembledTransaction } from "@stellar/stellar-sdk/contract";

import { DEPLOYMENT } from "@/lib/stellar/deployment";

import { simulationContractError } from "./registry";
import { type ConfirmedTransaction, signWithKeystore, submitAndConfirm } from "./submit";

/**
 * Camino común de toda escritura de los scripts del operador: rechaza si la
 * simulación falla con un error del contrato, firma con la identidad del
 * keystore, envía y espera `SUCCESS`. La clave nunca entra en este proceso.
 */
export async function simulateSignSubmit(
  tx: AssembledTransaction<unknown>,
  opts: { server: rpc.Server; keyName: string; label: string },
): Promise<ConfirmedTransaction> {
  const simError = simulationContractError(tx);
  if (simError) throw new Error(`${opts.label} rechazada en simulación: ${simError}`);
  if (!tx.built) throw new Error(`${opts.label} no produjo una transacción`);
  const expectedHash = Buffer.from(tx.built.hash()).toString("hex");
  const signed = await signWithKeystore(tx.built.toXDR(), opts.keyName);
  return submitAndConfirm(opts.server, signed, {
    networkPassphrase: DEPLOYMENT.networkPassphrase,
    expectedHash,
    contractId: DEPLOYMENT.contractId,
  });
}

/** Cierre del último ledger del RPC (Unix, s): el reloj de la cadena, no el del equipo. */
export async function latestLedgerTime(server: rpc.Server): Promise<number> {
  const latest = await server.getLatestLedger();
  const { ledgers } = await server.getLedgers({ startLedger: latest.sequence, pagination: { limit: 1 } });
  const ledger = ledgers?.[0];
  if (!ledger) throw new Error("el RPC no devolvió el último ledger");
  return Number(ledger.ledgerCloseTime);
}

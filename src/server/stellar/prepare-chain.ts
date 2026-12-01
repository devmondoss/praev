import "server-only";

import { rpc, TransactionBuilder } from "@stellar/stellar-sdk";

import { hexToBytes } from "@/lib/hash";
import { contractErrorFromMessage } from "@/lib/stellar/contract-errors";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ApiError, type ApiErrorCode } from "@/server/api/http";
import type { PrepareChain, TxStatus } from "@/server/forecasts/prepare";

import { Client } from "./bindings";
import { simulationContractError } from "./registry";

const CONTRACT_TO_API: Partial<Record<string, ApiErrorCode>> = {
  Closed: "QUESTION_CLOSED",
  InvalidSequence: "SEQ_CONFLICT",
  Terminal: "TERMINAL",
  RoleConflict: "ROLE_CONFLICT",
  NotFound: "QUESTION_NOT_FOUND",
};

function mapStatus(result: rpc.Api.GetTransactionResponse): TxStatus {
  if (result.status === rpc.Api.GetTransactionStatus.SUCCESS) return { state: "success", ledger: result.ledger };
  if (result.status === rpc.Api.GetTransactionStatus.FAILED) return { state: "failed", ledger: result.ledger };
  return { state: "not_found" };
}

/** `PrepareChain` real: arma la tx con los bindings, la entrega sin firmar y envía la que vuelve firmada. */
export function rpcPrepareChain(rpcUrl: string): PrepareChain {
  const base = { contractId: DEPLOYMENT.contractId, networkPassphrase: DEPLOYMENT.networkPassphrase, rpcUrl };
  const reader = new Client(base);
  const server = new rpc.Server(rpcUrl);

  return {
    async latestSeq(chainId, forecaster) {
      return (await reader.get_latest_seq({ id: hexToBytes(chainId), forecaster })).result;
    },

    async buildSubmitForecast({ chainId, forecaster, seq, commitment }) {
      const writer = new Client({ ...base, publicKey: forecaster });
      let tx;
      try {
        tx = await writer.submit_forecast({ id: hexToBytes(chainId), forecaster, seq, commitment: hexToBytes(commitment) });
      } catch (error) {
        const text = error instanceof Error ? error.message : String(error);
        if (/account.*not found|does not exist|404/i.test(text)) {
          throw new ApiError("INVALID_INPUT", "La cuenta no existe en testnet: fondéala con Friendbot antes de firmar.");
        }
        throw new ApiError("RPC_UNAVAILABLE", "No se pudo preparar la transacción. Reintenta en unos segundos.");
      }
      const simError = simulationContractError(tx);
      if (simError) {
        throw new ApiError(CONTRACT_TO_API[simError] ?? "INVALID_INPUT", `El contrato rechazó la tesis en simulación: ${simError}.`);
      }
      const sim = tx.simulation;
      if (sim && rpc.Api.isSimulationError(sim)) {
        throw new ApiError(CONTRACT_TO_API[contractErrorFromMessage(sim.error) ?? ""] ?? "INVALID_INPUT", "La simulación de la transacción falló.");
      }
      if (!tx.built) throw new ApiError("RPC_UNAVAILABLE", "La simulación no produjo una transacción.");
      const maxTime = Number(tx.built.timeBounds?.maxTime ?? 0);
      if (!maxTime) throw new ApiError("INTEGRITY_ERROR", "La transacción preparada no tiene vencimiento.");
      return { unsignedXdr: tx.built.toXDR(), txHash: Buffer.from(tx.built.hash()).toString("hex"), maxTime };
    },

    async send(signedXdr) {
      const tx = TransactionBuilder.fromXDR(signedXdr, DEPLOYMENT.networkPassphrase);
      const txHash = Buffer.from(tx.hash()).toString("hex");
      const sent = await server.sendTransaction(tx);
      if (sent.status === "TRY_AGAIN_LATER") throw new ApiError("RPC_UNAVAILABLE", "La red está ocupada. Reintenta en unos segundos.");
      if (sent.status === "ERROR") return { state: "failed", txHash };
      // Espera acotada: una función serverless no puede quedarse minutos; el cliente consulta el resto.
      const result = await server.pollTransaction(txHash, { attempts: 8 });
      const status = mapStatus(result);
      return { ...status, state: status.state === "not_found" ? "pending" : status.state, txHash };
    },

    async status(txHash) {
      return mapStatus(await server.getTransaction(txHash));
    },
  };
}

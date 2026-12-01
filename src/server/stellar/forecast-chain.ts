import "server-only";

import { rpc } from "@stellar/stellar-sdk";

import { bytesToHex, hexToBytes } from "@/lib/hash";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import type { ForecastChain } from "@/server/forecasts/seal";

import { Client } from "./bindings";
import { simulationContractError } from "./registry";
import { simulateSignSubmit } from "./write";

/**
 * `ForecastChain` real para cuentas operativas (el rival de IA y los makers de
 * la demo): firma con una identidad del keystore. Los humanos firmarán con su
 * wallet en el navegador (Sprint 2), nunca por aquí.
 */
export function keystoreForecastChain(opts: { rpcUrl: string; keyName: string; forecaster: string }): ForecastChain {
  const base = { contractId: DEPLOYMENT.contractId, networkPassphrase: DEPLOYMENT.networkPassphrase, rpcUrl: opts.rpcUrl };
  const reader = new Client(base);
  const writer = new Client({ ...base, publicKey: opts.forecaster });
  const server = new rpc.Server(opts.rpcUrl);

  return {
    async latestSeq(chainId, forecaster) {
      return (await reader.get_latest_seq({ id: hexToBytes(chainId), forecaster })).result;
    },

    async readForecast(chainId, forecaster, seq) {
      const tx = await reader.get_forecast({ id: hexToBytes(chainId), forecaster, seq });
      if (tx.result.isOk()) {
        const f = tx.result.unwrap();
        return { commitment: bytesToHex(f.commitment), submittedAt: Number(f.submitted_at) };
      }
      if (simulationContractError(tx) === "NotFound") return null;
      throw new Error("get_forecast falló");
    },

    async submitForecast({ chainId, forecaster, seq, commitment }) {
      if (forecaster !== opts.forecaster) throw new Error("la cadena está configurada para otra cuenta");
      const tx = await writer.submit_forecast({
        id: hexToBytes(chainId),
        forecaster,
        seq,
        commitment: hexToBytes(commitment),
      });
      const confirmed = await simulateSignSubmit(tx, { server, keyName: opts.keyName, label: "submit_forecast" });
      const sealed = confirmed.events
        .map((e) => reader.parseEvent(e.body.v0.topics, e.body.v0.data))
        .find((e) => e?.name === "ForecastSubmitted");
      if (
        !sealed ||
        sealed.name !== "ForecastSubmitted" ||
        bytesToHex(sealed.data.id) !== chainId ||
        sealed.data.forecaster !== forecaster ||
        sealed.data.seq !== seq ||
        !sealed.data.commitment ||
        bytesToHex(sealed.data.commitment) !== commitment
      ) {
        throw new Error(`la tx ${confirmed.hash} dio SUCCESS pero sin el evento f_submitted esperado`);
      }
      return { txHash: confirmed.hash, ledger: confirmed.ledger, submittedAt: Number(sealed.data.submitted_at) };
    },
  };
}

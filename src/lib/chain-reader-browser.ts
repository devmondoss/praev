/**
 * Lector de solo lectura del contrato para el navegador (verificador): consulta el RPC
 * público de testnet por simulación, sin wallet ni claves. Solo se carga al verificar.
 */
import { DEFAULT_TESTNET_RPC_URL } from "@/lib/env";
import { bytesToHex, hexToBytes } from "@/lib/hash";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import type { ChainReader } from "@/lib/verify";

export async function browserChainReader(): Promise<ChainReader> {
  const { Client } = await import("@/server/stellar/bindings");
  const client = new Client({
    contractId: DEPLOYMENT.contractId,
    networkPassphrase: DEPLOYMENT.networkPassphrase,
    rpcUrl: process.env.NEXT_PUBLIC_STELLAR_RPC_URL || DEFAULT_TESTNET_RPC_URL,
  });
  return {
    async getQuestion(chainId) {
      const tx = await client.get_question({ id: hexToBytes(chainId) });
      if (!tx.result.isOk()) return null;
      const q = tx.result.unwrap();
      return {
        specHash: bytesToHex(q.spec_hash),
        curator: q.curator,
        resolver: q.resolver,
        mode: q.mode,
        closesAt: Number(q.closes_at),
        observationStart: Number(q.observation_start),
        observationEnd: Number(q.observation_end),
        resolveAfter: Number(q.resolve_after),
        resolveBy: Number(q.resolve_by),
        terminal: q.terminal,
      };
    },
    async getForecast(chainId, forecaster, seq) {
      const tx = await client.get_forecast({ id: hexToBytes(chainId), forecaster, seq });
      return tx.result.isOk() ? { commitment: bytesToHex(tx.result.unwrap().commitment) } : null;
    },
    async getResolution(chainId) {
      const tx = await client.get_resolution({ id: hexToBytes(chainId) });
      if (!tx.result.isOk()) return null;
      const r = tx.result.unwrap();
      return { outcome: r.outcome, evidenceHash: bytesToHex(r.evidence_hash) };
    },
  };
}

import "server-only";

import { rpc } from "@stellar/stellar-sdk";

import { bytesToHex, hexToBytes } from "@/lib/hash";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import type { ResolutionChain } from "@/server/oracle/resolve";

import { Client } from "./bindings";
import { simulationContractError } from "./registry";
import { latestLedgerTime, simulateSignSubmit } from "./write";

/** `ResolutionChain` real: firma con la identidad del resolvedor (`resolver`) del keystore. */
export function keystoreResolutionChain(opts: { rpcUrl: string; keyName: string; resolver: string }): ResolutionChain {
  const base = { contractId: DEPLOYMENT.contractId, networkPassphrase: DEPLOYMENT.networkPassphrase, rpcUrl: opts.rpcUrl };
  const reader = new Client(base);
  const writer = new Client({ ...base, publicKey: opts.resolver });
  const server = new rpc.Server(opts.rpcUrl);

  async function confirmed(
    label: string,
    chainId: string,
    evidenceHash: string,
    expectedEvent: "QuestionResolved" | "QuestionInvalidated",
    tx: Awaited<ReturnType<Client["resolve"]>>,
  ) {
    const result = await simulateSignSubmit(tx, { server, keyName: opts.keyName, label });
    const event = result.events
      .map((e) => reader.parseEvent(e.body.v0.topics, e.body.v0.data))
      .find((e) => e?.name === expectedEvent);
    if (
      !event ||
      event.name !== expectedEvent ||
      bytesToHex(event.data.id) !== chainId ||
      !event.data.evidence_hash ||
      bytesToHex(event.data.evidence_hash) !== evidenceHash
    ) {
      throw new Error(`la tx ${result.hash} dio SUCCESS pero sin el evento ${expectedEvent} esperado`);
    }
    return { txHash: result.hash, ledger: result.ledger };
  }

  return {
    ledgerTime: () => latestLedgerTime(server),

    async readResolution(chainId) {
      const tx = await reader.get_resolution({ id: hexToBytes(chainId) });
      if (tx.result.isOk()) {
        const r = tx.result.unwrap();
        return { outcome: r.outcome, evidenceHash: bytesToHex(r.evidence_hash) };
      }
      if (simulationContractError(tx) === "NotFound") return null;
      throw new Error("get_resolution falló");
    },

    async resolve({ chainId, outcome, evidenceHash }) {
      const tx = await writer.resolve({ id: hexToBytes(chainId), outcome, evidence_hash: hexToBytes(evidenceHash) });
      return confirmed("resolve", chainId, evidenceHash, "QuestionResolved", tx);
    },

    async invalidate({ chainId, evidenceHash }) {
      const tx = await writer.invalidate({ id: hexToBytes(chainId), evidence_hash: hexToBytes(evidenceHash) });
      return confirmed("invalidate", chainId, evidenceHash, "QuestionInvalidated", tx);
    },
  };
}

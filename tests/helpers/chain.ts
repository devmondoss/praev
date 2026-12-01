import type { rpc } from "@stellar/stellar-sdk";

import type { EventParser } from "@/server/chain/events";
import type { ContractEvent } from "@/server/stellar/bindings";

const TOID_SHIFT = BigInt(4_294_967_296);

/** Cursor de getEvents para un ledger dado (TOID `<ledger·2³²>-<evento>`). */
export const cursorAt = (ledger: number) => `${(BigInt(ledger) * TOID_SHIFT).toString().padStart(19, "0")}-4294967295`;

export type FakeEvent = { id: string; ledger: number; time: number; txHash: string; event: ContractEvent };

/** Evento tal como lo devuelve el RPC; el XDR de mentira lleva el id para que el parser falso lo encuentre. */
export function rawEvent(e: FakeEvent): rpc.Api.EventResponse {
  return {
    id: e.id,
    type: "contract",
    ledger: e.ledger,
    ledgerClosedAt: new Date(e.time * 1000).toISOString(),
    transactionIndex: 0,
    operationIndex: 0,
    txHash: e.txHash,
    topic: [{ toXDR: () => e.id }] as never,
    value: { toXDR: () => "AAAA" } as never,
  };
}

export function parserFor(events: FakeEvent[]): EventParser {
  const byId = new Map(events.map((e) => [e.id, e.event]));
  return { parseEvent: (topics) => byId.get(topics[0]!.toXDR("base64")) };
}

/** Fuente RPC falsa: devuelve las páginas en orden y guarda las peticiones recibidas. */
export function pagedSource(pages: Partial<rpc.Api.GetEventsResponse>[]) {
  let call = 0;
  const requests: unknown[] = [];
  return {
    requests,
    source: {
      async getEvents(request: unknown) {
        requests.push(request);
        const page = pages[Math.min(call++, pages.length - 1)]!;
        return {
          events: [],
          cursor: cursorAt(100),
          latestLedger: 100,
          oldestLedger: 1,
          latestLedgerCloseTime: "1000",
          oldestLedgerCloseTime: "1",
          ...page,
        } as rpc.Api.GetEventsResponse;
      },
    },
  };
}

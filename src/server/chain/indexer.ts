import "server-only";

import type { rpc } from "@stellar/stellar-sdk";

import { advanceSyncState, getSyncState, type SyncState } from "@/server/db/sync";
import type { Db } from "@/server/db/sql";

import { type DecodedEvent, decodeEvent, type EventParser } from "./events";
import { ChainConflictError, projectEvent } from "./projection";

/** Lo mínimo del cliente RPC que el indexador usa; permite probarlo sin red. */
export type EventSource = Pick<rpc.Server, "getEvents">;

export type IndexerPorts = {
  db: Db;
  deploymentId: string;
  contractId: string;
  /** Ledger del despliegue: de aquí se parte la primera vez. */
  deployLedger: number;
  source: EventSource;
  parser: EventParser;
  pageSize?: number;
  /** Ignora el cursor y relee desde el despliegue (reproyecta huérfanos; es idempotente). */
  full?: boolean;
};

export type IndexerReport = {
  pages: number;
  events: number;
  projected: number;
  duplicates: number;
  orphans: number;
  unknown: number;
  conflicts: string[];
  gap: boolean;
  state: SyncState;
};

/** El cursor o el despliegue quedaron fuera de la retención del RPC: no se finge historia completa. */
export class IndexerGapError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IndexerGapError";
  }
}

/**
 * Ledger al que llegó un cursor de `getEvents` (TOID `<ledger·2³²+…>-<evento>`).
 * El RPC escanea como mucho unos 10 000 ledgers por llamada, así que una página
 * corta NO significa «al día»: hay que llegar hasta el último ledger del RPC.
 */
export function cursorLedger(cursor: string): number {
  const toid = cursor.split("-")[0] ?? "";
  if (!/^\d+$/.test(toid)) throw new Error(`cursor de getEvents inesperado: ${cursor}`);
  return Number(BigInt(toid) / BigInt(4_294_967_296));
}

const filters = (contractId: string) => [{ type: "contract" as const, contractIds: [contractId] }];

function isOutOfRange(error: unknown): boolean {
  const text = error instanceof Error ? error.message : String(error);
  return /startLedger|out of range|ledger range|retention/i.test(text);
}

/**
 * Reconcilia la base con los eventos del contrato (HU-19, 07-engineering/04-reconcile):
 * lee `getEvents` con el cursor real del RPC, proyecta cada evento y persiste
 * el cursor solo cuando terminó todos los eventos de la página. Repetir no
 * duplica; un conflicto se informa y no se sobrescribe. Al agotar los eventos
 * deja `last_ledger_time` en el cierre del último ledger del RPC, que es el reloj
 * de la regla de revelado.
 */
export async function runIndexer(ports: IndexerPorts): Promise<IndexerReport> {
  const limit = ports.pageSize ?? 200;
  const stored = await getSyncState(ports.db, ports.deploymentId);
  const report: IndexerReport = {
    pages: 0,
    events: 0,
    projected: 0,
    duplicates: 0,
    orphans: 0,
    unknown: 0,
    conflicts: [],
    gap: false,
    state: stored ?? { cursor: null, lastLedger: null, lastLedgerTime: null },
  };

  let cursor = ports.full ? null : (stored?.cursor ?? null);
  let last: rpc.Api.GetEventsResponse | null = null;
  let previousPageCursor: string | null = null;

  for (;;) {
    let page: rpc.Api.GetEventsResponse;
    try {
      page = await ports.source.getEvents(
        cursor
          ? { filters: filters(ports.contractId), cursor, limit }
          : { filters: filters(ports.contractId), startLedger: ports.deployLedger, limit },
      );
    } catch (error) {
      if (isOutOfRange(error)) {
        report.gap = true;
        throw new IndexerGapError(
          `el ${cursor ? "cursor guardado" : `ledger de despliegue ${ports.deployLedger}`} quedó fuera de la retención del RPC; no se puede afirmar historia completa`,
        );
      }
      throw error;
    }
    // Un cursor previo anterior al ledger más antiguo retenido también es un hueco.
    if (!ports.full && stored?.lastLedger != null && stored.lastLedger < page.oldestLedger && report.pages === 0) {
      report.gap = true;
      throw new IndexerGapError(
        `el último ledger indexado (${stored.lastLedger}) es anterior al más antiguo retenido (${page.oldestLedger})`,
      );
    }
    report.pages += 1;

    for (const raw of page.events) {
      report.events += 1;
      const decoded: DecodedEvent | null = decodeEvent(ports.parser, raw);
      if (!decoded) {
        report.unknown += 1; // se cuenta y se informa; nunca se descarta en silencio
        continue;
      }
      try {
        const result = await projectEvent(ports.db, ports.deploymentId, decoded);
        if (result === "projected") report.projected += 1;
        else if (result === "duplicate") report.duplicates += 1;
        else report.orphans += 1;
      } catch (error) {
        if (error instanceof ChainConflictError) report.conflicts.push(`${raw.id}: ${error.message}`);
        else throw error;
      }
    }

    const noProgress = page.cursor === previousPageCursor && page.events.length > 0;
    if (noProgress) throw new Error(`el RPC devolvió el mismo cursor con eventos (${page.cursor}): se aborta para no repetir`);
    cursor = page.cursor;
    previousPageCursor = page.cursor;
    last = page;
    const previous = report.state.lastLedger === null ? null : report.state;
    const stalled = page.cursor === (stored?.cursor ?? null) && report.pages === 1 && page.events.length === 0;
    const drained = (page.events.length < limit && cursorLedger(page.cursor) >= page.latestLedger) || stalled;
    // El reloj de revelado solo salta al último ledger del RPC al agotar los eventos; en una
    // página intermedia llega hasta su último evento (lo realmente procesado) o se queda donde estaba.
    const tail = page.events.at(-1);
    const progress = drained
      ? { lastLedger: page.latestLedger, lastLedgerTime: Number(page.latestLedgerCloseTime) }
      : tail
        ? { lastLedger: tail.ledger, lastLedgerTime: Math.floor(Date.parse(tail.ledgerClosedAt) / 1000) }
        : { lastLedger: previous?.lastLedger ?? ports.deployLedger, lastLedgerTime: previous?.lastLedgerTime ?? 0 };
    // Con conflictos no se avanza el cursor: se quedan a la vista hasta resolverse a mano.
    if (report.conflicts.length === 0) {
      report.state = await advanceSyncState(ports.db, ports.deploymentId, { cursor: page.cursor, ...progress });
    }
    if (drained) break;
  }

  if (!last) throw new Error("el indexador no obtuvo ninguna página");
  return report;
}

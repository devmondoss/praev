import "server-only";

import type { rpc, xdr } from "@stellar/stellar-sdk";

import { bytesToHex } from "@/lib/hash";
import type { ContractEvent } from "@/server/stellar/bindings";

/** Evento de contrato ya decodificado, con lo necesario para guardarlo y proyectarlo. */
export type DecodedEvent = {
  eventId: string;
  txHash: string;
  ledger: number;
  /** Instante en que cerró el ledger del evento (Unix, s). */
  ledgerTime: number;
  rawXdr: string;
  event: ContractEvent;
};

export type EventParser = { parseEvent(topics: xdr.ScVal[], data: xdr.ScVal): ContractEvent | undefined };

/**
 * Decodifica un evento de `getEvents`. Devuelve `null` si no corresponde a
 * ningún evento de la interfaz del contrato: quien llama lo cuenta y lo
 * informa, nunca lo descarta en silencio.
 */
export function decodeEvent(parser: EventParser, raw: rpc.Api.EventResponse): DecodedEvent | null {
  const event = parser.parseEvent(raw.topic, raw.value);
  if (!event) return null;
  return {
    eventId: raw.id,
    txHash: raw.txHash,
    ledger: raw.ledger,
    ledgerTime: Math.floor(Date.parse(raw.ledgerClosedAt) / 1000),
    rawXdr: JSON.stringify({ topic: raw.topic.map((t) => t.toXDR("base64")), value: raw.value.toXDR("base64") }),
    event,
  };
}

/** Los datos del evento como JSON estable: bytes en hex, enteros grandes como número seguro o texto. */
export function eventPayload(event: ContractEvent): Record<string, unknown> {
  const out: Record<string, unknown> = { name: event.name };
  for (const [key, value] of Object.entries(event.data)) {
    if (value instanceof Uint8Array) out[key] = bytesToHex(value);
    else if (typeof value === "bigint") out[key] = Number.isSafeInteger(Number(value)) ? Number(value) : value.toString();
    else out[key] = value;
  }
  return out;
}

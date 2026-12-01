import "server-only";

import { canonicalString } from "@/lib/hash";
import { type Db, toSafeInt } from "@/server/db/sql";

import { type DecodedEvent, eventPayload } from "./events";

export class ChainConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChainConflictError";
  }
}

export type ProjectionResult = "projected" | "duplicate" | "orphan";

type QuestionRow = { id: string; status: string; spec_hash: string; created_tx: string | null };

async function questionByChainId(db: Db, deploymentId: string, chainId: string): Promise<QuestionRow | null> {
  const [row] = await db.query<QuestionRow>(
    `select id, status, spec_hash, created_tx from questions where deployment_id = $1::uuid and chain_id = $2`,
    [deploymentId, chainId],
  );
  return row ?? null;
}

/** Guarda el evento crudo una sola vez; si ya estaba con otro contenido, es un conflicto. */
async function recordRaw(db: Db, deploymentId: string, ev: DecodedEvent): Promise<"new" | "same"> {
  const payload = eventPayload(ev.event);
  const [existing] = await db.query<{ tx_hash: string; ledger: unknown; payload: unknown }>(
    `select tx_hash, ledger, payload from chain_events where deployment_id = $1::uuid and event_id = $2`,
    [deploymentId, ev.eventId],
  );
  if (existing) {
    const same =
      existing.tx_hash === ev.txHash &&
      toSafeInt(existing.ledger, "ledger") === ev.ledger &&
      // jsonb reordena las claves: se compara la forma canónica, no el texto.
      canonicalString(existing.payload) === canonicalString(payload);
    if (!same) throw new ChainConflictError(`el evento ${ev.eventId} ya estaba guardado con otro contenido`);
    return "same";
  }
  // Objeto, no texto: postgres.js serializa los parámetros jsonb con JSON.stringify.
  await db.query(
    `insert into chain_events (deployment_id, event_id, tx_hash, ledger, payload, raw_xdr)
     values ($1::uuid, $2, $3, $4::bigint, $5::jsonb, $6)`,
    [deploymentId, ev.eventId, ev.txHash, ev.ledger, payload, ev.rawXdr],
  );
  return "new";
}

const TERMINAL = { QuestionResolved: "RESOLVED", QuestionInvalidated: "INVALID", QuestionCancelled: "CANCELLED" } as const;

async function setTerminal(db: Db, question: QuestionRow, status: "RESOLVED" | "INVALID" | "CANCELLED") {
  if (question.status === status) return;
  const rows = await db.query<{ id: string }>(
    `update questions set status = $2 where id = $1::uuid and status in ('DRAFT', 'REVIEW', 'OPEN') returning id`,
    [question.id, status],
  );
  if (rows.length === 0) {
    throw new ChainConflictError(`la pregunta ${question.id} ya es ${question.status}; la cadena dice ${status}`);
  }
}

/**
 * Proyecta un evento sobre las tablas de lectura. Idempotente: repetir el mismo
 * evento no cambia nada, y un evento que contradice lo ya guardado lanza
 * `ChainConflictError` sin sobrescribir. Un evento de una pregunta que la base
 * aún no conoce queda guardado crudo y se reporta como huérfano.
 */
export async function projectEvent(db: Db, deploymentId: string, ev: DecodedEvent): Promise<ProjectionResult> {
  return db.transaction(async (tx) => {
    const raw = await recordRaw(tx, deploymentId, ev);
    const chainId = Buffer.from(ev.event.data.id).toString("hex");
    const question = await questionByChainId(tx, deploymentId, chainId);
    if (!question) return "orphan";
    const { event } = ev;

    switch (event.name) {
      case "QuestionCreated": {
        const onChain = event.data.spec_hash ? Buffer.from(event.data.spec_hash).toString("hex") : null;
        if (onChain !== question.spec_hash) {
          throw new ChainConflictError(`el spec_hash on-chain de ${question.id} no coincide con la base`);
        }
        // Reconcilia el caso «el proceso murió tras confirmar la tx».
        if (question.status === "DRAFT" || question.status === "REVIEW") {
          await tx.query(
            `update questions set status = 'OPEN', created_tx = coalesce(created_tx, $2)
             where id = $1::uuid and status in ('DRAFT', 'REVIEW')`,
            [question.id, ev.txHash],
          );
        } else if (question.created_tx && question.created_tx !== ev.txHash) {
          throw new ChainConflictError(`la pregunta ${question.id} ya tiene otra tx de creación`);
        } else if (!question.created_tx) {
          await tx.query(`update questions set created_tx = $2 where id = $1::uuid and created_tx is null`, [
            question.id,
            ev.txHash,
          ]);
        }
        break;
      }
      case "ForecastSubmitted": {
        const { forecaster, seq, commitment, submitted_at } = event.data;
        if (seq === undefined || !commitment || submitted_at === undefined) {
          throw new ChainConflictError(`ForecastSubmitted incompleto en ${ev.eventId}`);
        }
        const commitmentHex = Buffer.from(commitment).toString("hex");
        const [existing] = await tx.query<{ commitment: string; tx_hash: string }>(
          `select commitment, tx_hash from forecasts where question_id = $1::uuid and address = $2 and seq = $3::integer`,
          [question.id, forecaster, seq],
        );
        if (existing) {
          if (existing.commitment !== commitmentHex || existing.tx_hash !== ev.txHash) {
            throw new ChainConflictError(`la versión ${seq} de ${forecaster} ya existe con otro compromiso o tx`);
          }
          break;
        }
        await tx.query(
          `insert into forecasts (question_id, address, seq, commitment, ledger_time, tx_hash, ledger)
           values ($1::uuid, $2, $3::integer, $4, $5::bigint, $6, $7::bigint)`,
          [question.id, forecaster, seq, commitmentHex, Number(submitted_at), ev.txHash, ev.ledger],
        );
        break;
      }
      case "QuestionResolved":
      case "QuestionInvalidated": {
        const { evidence_hash, outcome, resolved_at } = event.data;
        const expected = event.name === "QuestionInvalidated" ? 2 : outcome;
        if (!evidence_hash || resolved_at === undefined || (expected !== 0 && expected !== 1 && expected !== 2)) {
          throw new ChainConflictError(`${event.name} incompleto o con outcome inválido en ${ev.eventId}`);
        }
        const evidenceHex = Buffer.from(evidence_hash).toString("hex");
        const [existing] = await tx.query<{ outcome: unknown; evidence_hash: string; tx_hash: string }>(
          `select outcome, evidence_hash, tx_hash from resolutions where question_id = $1::uuid`,
          [question.id],
        );
        if (existing) {
          if (
            toSafeInt(existing.outcome, "outcome") !== expected ||
            existing.evidence_hash !== evidenceHex ||
            existing.tx_hash !== ev.txHash
          ) {
            throw new ChainConflictError(`la pregunta ${question.id} ya tiene otra resolución registrada`);
          }
        } else {
          await tx.query(
            `insert into resolutions (question_id, outcome, evidence_hash, ledger_time, tx_hash, ledger)
             values ($1::uuid, $2::smallint, $3, $4::bigint, $5, $6::bigint)`,
            [question.id, expected, evidenceHex, Number(resolved_at), ev.txHash, ev.ledger],
          );
        }
        await setTerminal(tx, question, TERMINAL[event.name]);
        break;
      }
      case "QuestionCancelled": {
        const reason = event.data.reason_hash ? Buffer.from(event.data.reason_hash).toString("hex") : null;
        await setTerminal(tx, question, TERMINAL.QuestionCancelled);
        await tx.query(
          `update questions set cancel_reason_hash = coalesce(cancel_reason_hash, $2) where id = $1::uuid`,
          [question.id, reason],
        );
        break;
      }
    }
    return raw === "same" ? "duplicate" : "projected";
  });
}

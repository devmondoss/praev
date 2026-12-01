import "server-only";

import { ProposalError, PROPOSAL_MAX_SKEW_SECONDS, sealProposal } from "@/domain/questions/proposal";
import { ApiError } from "@/server/api/http";
import { countOpenProposals, insertProposal } from "@/server/db/proposals";
import type { Db } from "@/server/db/sql";

import { verifyMessageSignature } from "./verify";

/** Propuestas sin revisar por taker: evita llenar la cola del curador. */
export const MAX_OPEN_PROPOSALS = 3;

/**
 * POST /proposals: valida la propuesta (sin montos ni datos personales), exige la firma de la
 * wallet del `requester` sobre el texto canónico, acota el reloj (anti-repetición) y limita las
 * pendientes. No da permisos: el curador decide si se publica (ADR-030).
 */
export async function submitProposal(
  db: Db,
  input: { proposal: unknown; signature: string },
  now: number,
): Promise<{ id: string; status: string; created: boolean }> {
  let sealed;
  try {
    sealed = await sealProposal(input.proposal);
  } catch (error) {
    if (error instanceof ProposalError) throw new ApiError("INVALID_INPUT", error.message);
    throw error;
  }
  const { proposal, message, bytes, hash } = sealed;
  if (Math.abs(now - proposal.createdAt) > PROPOSAL_MAX_SKEW_SECONDS) {
    throw new ApiError("INVALID_INPUT", "La hora de la propuesta no coincide con la del servidor; revisa el reloj de tu dispositivo.");
  }
  if (!(await verifyMessageSignature(proposal.requester, message, input.signature))) {
    throw new ApiError("INVALID_SIGNATURE", "La firma no corresponde a la cuenta que propone.");
  }
  // Si ya existe la misma propuesta firmada, es idempotente: no cuenta contra el límite.
  const result = await insertProposal(db, { proposal, bytes, hash, signature: input.signature });
  if (result.created && (await countOpenProposals(db, proposal.requester)) > MAX_OPEN_PROPOSALS) {
    await db.query(`delete from question_proposals where id = $1::uuid`, [result.stored.id]);
    throw new ApiError("RATE_LIMITED", `Ya tienes ${MAX_OPEN_PROPOSALS} propuestas sin revisar. Espera a que el curador responda.`);
  }
  return { id: result.stored.id, status: result.stored.status, created: result.created };
}

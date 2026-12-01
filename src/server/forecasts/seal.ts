import "server-only";

import { sealThesis, type ThesisPayload } from "@/domain/forecasts/thesis";
import { chainIdFromUuid } from "@/lib/hash";
import { getQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import { insertThesisPayload } from "@/server/db/theses";

export interface ForecastChain {
  latestSeq(chainId: string, forecaster: string): Promise<number>;
  readForecast(
    chainId: string,
    forecaster: string,
    seq: number,
  ): Promise<{ commitment: string; submittedAt: number } | null>;
  /** Firma, envía y devuelve solo tras `SUCCESS` con el evento `f_submitted` esperado. */
  submitForecast(args: {
    chainId: string;
    forecaster: string;
    seq: number;
    commitment: string;
  }): Promise<{ txHash: string; ledger: number; submittedAt: number }>;
}

export type SealPorts = { db: Db; chain: ForecastChain; now: () => number };

export type SealResult = {
  commitment: string;
  thesis: ThesisPayload;
  txHash: string;
  ledger: number;
  submittedAt: number;
};

/**
 * Sella una tesis en la cadena (operador; los humanos firman con su wallet):
 *  1. valida la tesis y calcula el compromiso;
 *  2. comprueba que la pregunta está abierta y que `seq` es el siguiente de la cadena;
 *  3. guarda los bytes ANTES de enviar, para poder revelarlos al cierre;
 *  4. envía y espera SUCCESS con su evento;
 *  5. relee el contrato y compara el compromiso.
 * La proyección a `forecasts` la hace el indexador a partir del evento.
 */
export async function sealForecast(
  ports: SealPorts,
  input: unknown,
  source: "agent" | "prepare" = "agent",
): Promise<SealResult> {
  const { thesis, bytes, commitment } = await sealThesis(input);
  const question = await getQuestion(ports.db, thesis.questionId);
  if (!question) throw new Error(`la pregunta ${thesis.questionId} no existe`);
  if (question.status !== "OPEN") throw new Error(`la pregunta ${thesis.questionId} está ${question.status}, no OPEN`);
  if (ports.now() >= question.spec.closesAt) throw new Error("el plazo de pronóstico de la pregunta ya terminó");
  if (thesis.informationCutoff > ports.now()) throw new Error("informationCutoff está en el futuro");

  const chainId = await chainIdFromUuid(thesis.questionId);
  const latest = await ports.chain.latestSeq(chainId, thesis.forecaster);
  if (thesis.seq !== latest + 1) {
    throw new Error(`seq ${thesis.seq} no es el siguiente de la cadena (último ${latest})`);
  }

  await insertThesisPayload(ports.db, {
    questionId: thesis.questionId,
    address: thesis.forecaster,
    seq: thesis.seq,
    commitment,
    bytes,
    source,
  });

  const sent = await ports.chain.submitForecast({ chainId, forecaster: thesis.forecaster, seq: thesis.seq, commitment });
  const onChain = await ports.chain.readForecast(chainId, thesis.forecaster, thesis.seq);
  if (!onChain || onChain.commitment !== commitment) {
    throw new Error(`tras ${sent.txHash} el contrato no tiene el compromiso esperado`);
  }
  return { commitment, thesis, ...sent };
}

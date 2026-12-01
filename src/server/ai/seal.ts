import "server-only";

import { AI_PROMPT_VERSION, type ThesisOutput, thesisOutputSchema, toThesisPayload } from "@/domain/ai/schema";
import { generateSalt } from "@/domain/forecasts/thesis";
import { getAiRun, publishAiRun } from "@/server/db/ai-runs";
import { getQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import { type ForecastChain, sealForecast } from "@/server/forecasts/seal";
import { chainIdFromUuid } from "@/lib/hash";

/**
 * Tras la revisión del operador, el rival sella su tesis con la cuenta `agent`, por el mismo camino
 * que cualquier maker (`sealForecast`), y la corrida pasa a publicada. Una abstención o un error no
 * se sella. El modelo no tiene acceso a ninguna herramienta de firma.
 */
export async function sealAgentRun(
  ports: { db: Db; chain: ForecastChain; now: () => number },
  runId: string,
  agentAddress: string,
): Promise<{ txHash: string; commitment: string }> {
  const run = await getAiRun(ports.db, runId);
  if (!run || run.kind !== "forecast") throw new Error("la corrida no existe o no es un forecast");
  if (run.status !== "forecast") throw new Error(`la corrida está en estado ${run.status}: solo un forecast válido se sella`);
  if (run.published) throw new Error("la corrida ya está publicada");
  const question = await getQuestion(ports.db, run.questionId);
  if (!question || question.status !== "OPEN") throw new Error("la pregunta ya no está abierta");

  // `anchorDiffBps` lo agrega la aplicación al guardar; no forma parte de lo que dijo el modelo.
  const modelOutput = { ...(run.output ?? {}) };
  delete modelOutput.anchorDiffBps;
  const parsed = thesisOutputSchema.safeParse(modelOutput);
  if (!parsed.success) throw new Error("la salida guardada no cumple el esquema");
  const output: ThesisOutput = parsed.data;
  const chainId = await chainIdFromUuid(run.questionId);
  const seq = (await ports.chain.latestSeq(chainId, agentAddress)) + 1;

  const thesis = toThesisPayload(output, {
    questionId: run.questionId,
    forecaster: agentAddress,
    seq,
    informationCutoff: Math.min(run.cutoff, ports.now()),
    salt: generateSalt(),
    agent: { model: run.model, provider: run.provider ?? "desconocido", promptVersion: AI_PROMPT_VERSION },
  });
  const sealed = await sealForecast(ports, thesis, "agent");
  await publishAiRun(ports.db, runId);
  return { txHash: sealed.txHash, commitment: sealed.commitment };
}

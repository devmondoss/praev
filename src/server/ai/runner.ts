import "server-only";

import {
  AI_ADAPTER_VERSION,
  AI_PROMPT_VERSION,
  AiValidationError,
  buildUserPrompt,
  evidenceBriefSchema,
  SYSTEM_PROMPT_BRIEF,
  SYSTEM_PROMPT_FORECAST,
  thesisOutputSchema,
  validateBrief,
  validateThesisOutput,
} from "@/domain/ai/schema";
import { describeRule } from "@/lib/question-view";
import { getBaseline } from "@/server/db/baselines";
import { type AiRun, insertAiRun } from "@/server/db/ai-runs";
import { getQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";

import { buildBundle } from "./bundle";
import { type LlmClient, LlmError, jsonSchemaOf } from "./llm";

export type RunnerPorts = { db: Db; llm: LlmClient; now: () => number };

/**
 * Una corrida del agente (05-ai/01-agent). Solo ve la spec congelada, la evidencia admitida
 * anterior al corte y el ancla; nunca el resultado. Lo que el modelo devuelve se valida
 * (esquema, abstención, ids, fechas, ausencia de probabilidades en el brief) antes de guardarse:
 * un rechazo, un truncado o una salida inválida quedan registrados como `error`, nunca como 50 %.
 * No firma nada: el operador revisa y firma aparte.
 */
export type AgentRequest = {
  question: NonNullable<Awaited<ReturnType<typeof getQuestion>>>;
  cutoff: number;
  bundle: Awaited<ReturnType<typeof buildBundle>>;
  baselineBps: number | null;
  system: string;
  user: string;
  schemaName: string;
  schema: Record<string, unknown>;
};

/**
 * La petición exacta que ve el modelo, sin llamarlo. Aplica las mismas guardas que una corrida
 * (pregunta abierta, antes del cierre) y sirve a quien produce la salida fuera de OpenRouter
 * (ADR-040) para ver el mismo prompt, el mismo esquema y los mismos ids de evidencia admitidos.
 */
export async function prepareAgentRequest(ports: RunnerPorts, questionId: string, kind: "forecast" | "brief"): Promise<AgentRequest> {
  const question = await getQuestion(ports.db, questionId);
  if (!question) throw new Error(`la pregunta ${questionId} no existe`);
  if (question.status !== "OPEN") throw new Error(`la pregunta está ${question.status}: el agente solo trabaja sobre preguntas abiertas`);
  const cutoff = ports.now();
  if (cutoff >= question.spec.closesAt) throw new Error("la pregunta ya cerró: el agente no pronostica después del cierre");
  const bundle = await buildBundle(ports.db, question.spec, cutoff);
  const baseline = await getBaseline(ports.db, questionId);
  const user = buildUserPrompt({
    title: question.spec.title,
    rule: describeRule(question.spec),
    anchorBps: baseline?.probabilityBps ?? null,
    closesAt: question.spec.closesAt,
    cutoff,
    bundle,
  });
  const forecast = kind === "forecast";
  return {
    question,
    cutoff,
    bundle,
    baselineBps: baseline?.probabilityBps ?? null,
    system: forecast ? SYSTEM_PROMPT_FORECAST : SYSTEM_PROMPT_BRIEF,
    user,
    schemaName: forecast ? "praev_thesis_output" : "praev_evidence_brief",
    schema: jsonSchemaOf(forecast ? thesisOutputSchema : evidenceBriefSchema),
  };
}

export async function runAgent(ports: RunnerPorts, questionId: string, kind: "forecast" | "brief"): Promise<AiRun> {
  const { cutoff, bundle, baselineBps, system, user, schemaName, schema } = await prepareAgentRequest(ports, questionId, kind);
  const base = { questionId, kind, promptVersion: AI_PROMPT_VERSION, adapterVersion: AI_ADAPTER_VERSION, cutoff } as const;

  // Sin evidencia no hay base: se abstiene sin gastar una llamada (un brief sin evidencia no tiene qué resumir).
  if (bundle.length === 0) {
    if (kind === "brief") throw new Error("no hay evidencia admitida para resumir");
    return insertAiRun(ports.db, {
      ...base,
      model: "ninguno",
      provider: null,
      inputTokens: null,
      outputTokens: null,
      status: "abstain",
      output: { status: "abstain", probabilityBps: null, reason: "sin evidencia admitida anterior al corte" },
    });
  }

  const forecast = kind === "forecast";
  try {
    const result = await ports.llm.complete({ system, user, schemaName, schema });
    const common = { ...base, model: result.model, provider: result.provider, inputTokens: result.inputTokens, outputTokens: result.outputTokens };
    if (forecast) {
      const out = validateThesisOutput(result.text, { bundle, cutoff });
      return insertAiRun(ports.db, {
        ...common,
        status: out.status === "abstain" ? "abstain" : "forecast",
        output: { ...out, anchorDiffBps: out.anchorBps !== null && baselineBps !== null ? out.anchorBps - baselineBps : null },
      });
    }
    const brief = validateBrief(result.text, { bundle, cutoff });
    return insertAiRun(ports.db, { ...common, status: "brief", output: brief });
  } catch (error) {
    const code = error instanceof AiValidationError ? error.code : error instanceof LlmError ? error.kind : null;
    await insertAiRun(ports.db, {
      ...base,
      model: "sin respuesta válida",
      provider: null,
      inputTokens: null,
      outputTokens: null,
      status: "error",
      output: { error: code ?? "UNKNOWN", message: code ? (error as Error).message : "error inesperado" },
    });
    throw error;
  }
}

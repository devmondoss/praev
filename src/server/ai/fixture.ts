import "server-only";

import type { LlmClient } from "./llm";

/**
 * Cliente «fixture» para preguntas DEMO (05-ai/01-agent: modo fixture explícito): devuelve una salida
 * fija y válida, etiquetada con proveedor `fixture`. Nunca se usa en LIVE ni se presenta como una
 * predicción real; sirve para probar el camino de firma del rival sin gastar una llamada.
 */
export function fixtureLlm(evidenceIds: readonly string[]): LlmClient {
  return {
    async complete(request) {
      const brief = request.schemaName === "praev_evidence_brief";
      const first = evidenceIds[0];
      const text = brief
        ? JSON.stringify({
            items: first ? [{ evidenceId: first, summary: "Pieza de evidencia de la simulación técnica.", bearing: "neutral" }] : [],
            dataNotes: ["Brief de fixture: simulación técnica, no observación oficial."],
            limitations: ["Datos sintéticos."],
          })
        : JSON.stringify({
            status: "forecast",
            probabilityBps: 6000,
            anchorBps: 5000,
            factors: [{ label: "Fixture: sin base real, solo para probar el camino de firma", direction: "up" }],
            supportingEvidenceIds: first ? [first] : [],
            contradictingEvidenceIds: [],
            changeMyMind: "Fixture: no cambia.",
            note: "DEMO: salida fija del modo fixture, no es una predicción real.",
            limitations: ["Salida de fixture."],
          });
      return { text, model: "fixture-demo", provider: "fixture", inputTokens: null, outputTokens: null };
    },
  };
}

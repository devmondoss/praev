import "server-only";

import type { LlmClient } from "./llm";

/**
 * Cliente de salida entregada por el operador (ADR-040): devuelve un texto ya producido por un
 * modelo real fuera de OpenRouter (p. ej. la sesión de Claude Code que opera praev). El texto
 * pasa por las mismas validaciones que cualquier salida (esquema, ids de evidencia, corte,
 * abstención) y se guarda con el modelo y proveedor declarados, nunca como `openrouter`.
 */
export function providedLlm(opts: { text: string; model: string; provider: string }): LlmClient {
  return {
    async complete() {
      return { text: opts.text, model: opts.model, provider: opts.provider, inputTokens: null, outputTokens: null };
    },
  };
}

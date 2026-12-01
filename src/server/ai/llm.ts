import "server-only";

import { z } from "zod";

export type LlmRequest = {
  system: string;
  user: string;
  /** Nombre y esquema JSON del formato estructurado (derivado de Zod). */
  schemaName: string;
  schema: Record<string, unknown>;
};

export type LlmResult = {
  text: string;
  /** Modelo y proveedor que OpenRouter dice haber usado: el enrutado puede variar. */
  model: string;
  provider: string;
  inputTokens: number | null;
  outputTokens: number | null;
};

export interface LlmClient {
  complete(request: LlmRequest): Promise<LlmResult>;
}

/** Error del proveedor: `refusal` y `incomplete` no se convierten nunca en un 50 %. */
export class LlmError extends Error {
  constructor(
    readonly kind: "refusal" | "incomplete" | "http" | "timeout" | "empty",
    message: string,
    readonly retryable = false,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

export const LLM_TIMEOUT_MS = 45_000;

/** Esquema JSON de un esquema Zod, sin el `$schema` que el proveedor no necesita. */
export function jsonSchemaOf(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { target: "draft-7" }) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

type ResponsesBody = {
  model?: string;
  provider?: string | { name?: string };
  status?: string;
  incomplete_details?: { reason?: string } | null;
  output?: { type?: string; content?: { type?: string; text?: string; refusal?: string }[] }[];
  usage?: { input_tokens?: number; output_tokens?: number };
  error?: { message?: string };
};

/**
 * OpenRouter, API Responses (ADR-021): `text.format` con `json_schema` estricto y
 * `provider.require_parameters: true` para enrutar solo a proveedores que cumplen el esquema.
 * Un reintento como máximo, solo ante un fallo transitorio; nunca ante un rechazo del modelo.
 */
export function openRouterClient(opts: {
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxOutputTokens?: number;
}): LlmClient {
  const doFetch = opts.fetchImpl ?? fetch;

  async function once(request: LlmRequest): Promise<LlmResult> {
    let response: Response;
    try {
      response = await doFetch("https://openrouter.ai/api/v1/responses", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${opts.apiKey}` },
        body: JSON.stringify({
          model: opts.model,
          input: [
            { role: "system", content: request.system },
            { role: "user", content: request.user },
          ],
          text: { format: { type: "json_schema", name: request.schemaName, strict: true, schema: request.schema } },
          provider: { require_parameters: true },
          max_output_tokens: opts.maxOutputTokens ?? 1500,
        }),
        signal: AbortSignal.timeout(opts.timeoutMs ?? LLM_TIMEOUT_MS),
      });
    } catch (error) {
      const timeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
      throw new LlmError(timeout ? "timeout" : "http", timeout ? "el modelo no respondió a tiempo" : "no se pudo contactar a OpenRouter", true);
    }
    const body = (await response.json().catch(() => ({}))) as ResponsesBody;
    if (!response.ok) {
      const transient = response.status === 429 || response.status >= 500;
      throw new LlmError("http", `OpenRouter respondió ${response.status}${body.error?.message ? `: ${body.error.message}` : ""}`, transient);
    }
    if (body.status === "incomplete") {
      throw new LlmError("incomplete", `respuesta incompleta (${body.incomplete_details?.reason ?? "sin motivo"}): no se interpreta`);
    }
    const parts = (body.output ?? []).filter((o) => o.type === "message").flatMap((o) => o.content ?? []);
    if (parts.some((p) => p.type === "refusal")) throw new LlmError("refusal", "el modelo rechazó la solicitud: no se repite");
    const text = parts.find((p) => p.type === "output_text")?.text;
    if (!text) throw new LlmError("empty", "el modelo no devolvió texto");
    const provider = typeof body.provider === "string" ? body.provider : (body.provider?.name ?? "desconocido");
    return {
      text,
      model: body.model ?? opts.model,
      provider,
      inputTokens: body.usage?.input_tokens ?? null,
      outputTokens: body.usage?.output_tokens ?? null,
    };
  }

  return {
    async complete(request) {
      try {
        return await once(request);
      } catch (error) {
        if (error instanceof LlmError && error.retryable) return once(request); // un solo reintento transitorio
        throw error;
      }
    },
  };
}

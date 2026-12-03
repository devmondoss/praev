// HU-33/34/49: el agente propone, la aplicación valida. Esquema, abstención, evidencia admitida,
// brief sin probabilidades, cliente OpenRouter y el sellado tras la revisión del operador.
import { readFileSync } from "node:fs";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { AiValidationError, buildUserPrompt, type BundleItem, toThesisPayload, validateBrief, validateThesisOutput } from "@/domain/ai/schema";
import { fxDailySpec } from "@/domain/questions/templates/fx-daily";
import { hashQuestionSpec } from "@/domain/questions/spec";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { getPublishedBrief, publishAiRun } from "@/server/db/ai-runs";
import { setBaseline } from "@/server/db/baselines";
import { ensureDeployment } from "@/server/db/deployments";
import { insertQuestion } from "@/server/db/questions";
import { insertResolutionEvidence } from "@/server/db/resolution";
import type { Db } from "@/server/db/sql";
import { fixtureLlm } from "@/server/ai/fixture";
import { jsonSchemaOf, type LlmClient, LlmError, openRouterClient } from "@/server/ai/llm";
import { providedLlm } from "@/server/ai/provided";
import { prepareAgentRequest, runAgent } from "@/server/ai/runner";
import { sealAgentRun } from "@/server/ai/seal";
import type { ForecastChain } from "@/server/forecasts/seal";
import { thesisOutputSchema } from "@/domain/ai/schema";

import { migratedDb } from "../helpers/pglite";
import { CURATOR, RESOLVER } from "../helpers/specs";

const BCRP = new Uint8Array(readFileSync(path.resolve(__dirname, "../../fixtures/sources/bcrp/PD04638PD-2026-11-12_2026-11-28.json")));
const ID = "3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c";
const E1 = "11111111-1111-4111-8111-111111111111";
const E2 = "22222222-2222-4222-8222-222222222222";
const bundle: BundleItem[] = [
  { evidenceId: E1, label: "BCRP", publishedAt: 100, summary: "serie" },
  { evidenceId: E2, label: "BCRP 2", publishedAt: 500, summary: "otra" },
];
const ctx = { bundle, cutoff: 200 };

const forecast = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    status: "forecast",
    probabilityBps: 6200,
    anchorBps: 5000,
    factors: [{ label: "Tendencia al alza", direction: "up" }],
    supportingEvidenceIds: [E1],
    contradictingEvidenceIds: [],
    changeMyMind: "Una intervención del BCRP",
    note: "Estimación breve.",
    limitations: [],
    ...over,
  });

describe("validateThesisOutput", () => {
  it("acepta un forecast con evidencia admitida", () => {
    expect(validateThesisOutput(forecast(), ctx)).toMatchObject({ status: "forecast", probabilityBps: 6200 });
  });

  it("rechaza fuera de rango, ids inventados o posteriores al corte, repetidos, abstención con número y forecast sin número", () => {
    const code = (text: string) => {
      try {
        validateThesisOutput(text, ctx);
        return "ok";
      } catch (e) {
        return e instanceof AiValidationError ? e.code : "otro";
      }
    };
    expect(code(forecast({ probabilityBps: 10_001 }))).toBe("SCHEMA");
    expect(code(forecast({ probabilityBps: 62.5 }))).toBe("SCHEMA");
    expect(code(forecast({ extra: 1 }))).toBe("SCHEMA");
    expect(code(forecast({ supportingEvidenceIds: ["99999999-9999-4999-8999-999999999999"] }))).toBe("UNKNOWN_EVIDENCE");
    expect(code(forecast({ supportingEvidenceIds: [E2] }))).toBe("LATE_EVIDENCE"); // publicada después del corte
    expect(code(forecast({ supportingEvidenceIds: [E1], contradictingEvidenceIds: [E1] }))).toBe("DUPLICATE_EVIDENCE");
    expect(code(forecast({ status: "abstain", probabilityBps: 5000 }))).toBe("ABSTAIN_MIX");
    expect(code(forecast({ probabilityBps: null }))).toBe("FORECAST_NULL");
    expect(code("no es json")).toBe("NOT_JSON");
    expect(code(forecast({ status: "abstain", probabilityBps: null, anchorBps: null, supportingEvidenceIds: [] }))).toBe("ok");
  });
});

describe("validateBrief", () => {
  const brief = (summary: string, over: Record<string, unknown> = {}) =>
    JSON.stringify({ items: [{ evidenceId: E1, summary, bearing: "neutral" }], dataNotes: [], limitations: [], ...over });

  it("acepta un resumen sin probabilidades", () => {
    expect(validateBrief(brief("El dólar subió en los últimos días."), ctx).items).toHaveLength(1);
  });

  it("rechaza cualquier probabilidad o porcentaje de pronóstico, en ítems o notas", () => {
    for (const bad of ["Probabilidad de 60 % de subir", "hay 60% de chances", "con probabilidad cercana a 0,6"]) {
      expect(() => validateBrief(brief(bad), ctx), bad).toThrow(/probabilidad/);
    }
    expect(() => validateBrief(brief("ok", { dataNotes: ["sube con 70 %"] }), ctx)).toThrow(/probabilidad/);
  });

  it("rechaza ids que no están en la evidencia o son posteriores al corte", () => {
    expect(() => validateBrief(JSON.stringify({ items: [{ evidenceId: "99999999-9999-4999-8999-999999999999", summary: "x", bearing: "neutral" }], dataNotes: [], limitations: [] }), ctx)).toThrow(/no está/);
    expect(() => validateBrief(JSON.stringify({ items: [{ evidenceId: E2, summary: "x", bearing: "neutral" }], dataNotes: [], limitations: [] }), ctx)).toThrow(/posterior/);
  });
});

describe("conversión y prompt", () => {
  it("la tesis firmable sale del modelo + la aplicación (id, dirección, hora, procedencia, sal)", () => {
    const out = validateThesisOutput(forecast(), ctx);
    const thesis = toThesisPayload(out, {
      questionId: ID,
      forecaster: "GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK",
      seq: 2,
      informationCutoff: 150,
      salt: "ab".repeat(32),
      agent: { model: "m", provider: "p", promptVersion: "v" },
    });
    expect(thesis).toMatchObject({ kind: "agent", seq: 2, probabilityBps: 6200, informationCutoff: 150, evidence: [{ kind: "praev", ref: E1 }] });
    expect(() => toThesisPayload(validateThesisOutput(forecast({ status: "abstain", probabilityBps: null, supportingEvidenceIds: [] }), ctx), { questionId: ID, forecaster: "G", seq: 1, informationCutoff: 1, salt: "", agent: { model: "m", provider: "p", promptVersion: "v" } })).toThrow(/solo un forecast/);
  });

  it("el prompt incluye la pregunta, el ancla y los ids, y no menciona el resultado", () => {
    const prompt = buildUserPrompt({ title: "¿Sube el dólar?", rule: ["regla uno"], anchorBps: 3158, closesAt: 1000, cutoff: 900, bundle });
    expect(prompt).toContain("¿Sube el dólar?");
    expect(prompt).toContain("3158 bps");
    expect(prompt).toContain(E1);
    expect(prompt).not.toMatch(/resultado|outcome|resolvió/i);
    expect(buildUserPrompt({ title: "t", rule: [], anchorBps: null, closesAt: 1, cutoff: 1, bundle: [] })).toContain("no disponible");
  });

  it("el esquema JSON enviado al proveedor es estricto y sin `$schema`", () => {
    const schema = jsonSchemaOf(thesisOutputSchema);
    expect(schema).not.toHaveProperty("$schema");
    expect(schema).toMatchObject({ type: "object", additionalProperties: false });
  });
});

describe("cliente de OpenRouter (Responses API)", () => {
  const okBody = { model: "proveedor/modelo", provider: "ProveedorX", status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: "{\"a\":1}" }] }], usage: { input_tokens: 10, output_tokens: 5 } };
  const reply = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status });
  const req = { system: "s", user: "u", schemaName: "n", schema: { type: "object" } };

  it("envía json_schema estricto con require_parameters y devuelve modelo y proveedor reales", async () => {
    let sent: { url: string; init: RequestInit } | null = null;
    const llm = openRouterClient({ apiKey: "k", model: "pedido/modelo", fetchImpl: (async (url: string, init: RequestInit) => ((sent = { url, init }), new Response(JSON.stringify(okBody)))) as typeof fetch });
    const r = await llm.complete(req);
    expect(r).toMatchObject({ text: "{\"a\":1}", model: "proveedor/modelo", provider: "ProveedorX", inputTokens: 10, outputTokens: 5 });
    expect(sent!.url).toBe("https://openrouter.ai/api/v1/responses");
    const body = JSON.parse(sent!.init.body as string);
    expect(body.text.format).toMatchObject({ type: "json_schema", strict: true, name: "n" });
    expect(body.provider).toEqual({ require_parameters: true });
    expect((sent!.init.headers as Record<string, string>).authorization).toBe("Bearer k");
  });

  it("un rechazo, una respuesta incompleta o vacía son errores: nunca un 50 %", async () => {
    const make = (body: unknown) => openRouterClient({ apiKey: "k", model: "m", fetchImpl: reply(200, body) as unknown as typeof fetch });
    await expect(make({ output: [{ type: "message", content: [{ type: "refusal", refusal: "no" }] }] }).complete(req)).rejects.toMatchObject({ kind: "refusal" });
    await expect(make({ status: "incomplete", incomplete_details: { reason: "max_output_tokens" } }).complete(req)).rejects.toMatchObject({ kind: "incomplete" });
    await expect(make({ output: [] }).complete(req)).rejects.toMatchObject({ kind: "empty" });
  });

  it("reintenta una sola vez ante un fallo transitorio, y nunca ante un rechazo", async () => {
    let calls = 0;
    const flaky = openRouterClient({ apiKey: "k", model: "m", fetchImpl: (async () => (++calls === 1 ? new Response("{}", { status: 503 }) : new Response(JSON.stringify(okBody)))) as typeof fetch });
    expect((await flaky.complete(req)).text).toBe("{\"a\":1}");
    expect(calls).toBe(2);
    calls = 0;
    const down = openRouterClient({ apiKey: "k", model: "m", fetchImpl: (async () => (++calls, new Response("{}", { status: 500 }))) as typeof fetch });
    await expect(down.complete(req)).rejects.toBeInstanceOf(LlmError);
    expect(calls).toBe(2); // un reintento y se rinde
    calls = 0;
    const refusal = openRouterClient({ apiKey: "k", model: "m", fetchImpl: (async () => (++calls, new Response(JSON.stringify({ output: [{ type: "message", content: [{ type: "refusal" }] }] })))) as typeof fetch });
    await expect(refusal.complete(req)).rejects.toMatchObject({ kind: "refusal" });
    expect(calls).toBe(1);
    const auth = openRouterClient({ apiKey: "k", model: "m", fetchImpl: reply(401, { error: { message: "clave" } }) as unknown as typeof fetch });
    await expect(auth.complete(req)).rejects.toMatchObject({ kind: "http", retryable: false });
  });
});

describe("runner y sellado", () => {
  let db: Db;
  let evidenceId: string;
  const now = () => 1_000;

  const spec = () => fxDailySpec({ id: ID, date: "2026-12-02", threshold: "3.465", country: "PE", mode: "LIVE", curator: CURATOR, resolver: RESOLVER });
  const llmReturning = (text: string): LlmClient => ({
    complete: async () => ({ text, model: "proveedor/modelo", provider: "ProveedorX", inputTokens: 100, outputTokens: 20 }),
  });

  beforeEach(async () => {
    db = await migratedDb();
    const s = spec();
    const { bytes, specHash } = await hashQuestionSpec(s);
    await insertQuestion(db, { deploymentId: await ensureDeployment(db, DEPLOYMENT), specBytes: bytes, specHash, status: "OPEN" });
    await setBaseline(db, { questionId: ID, probabilityBps: 3158, method: "anchor.v1", sampleSize: 247, fixedAt: 1 });
    evidenceId = (await insertResolutionEvidence(db, { questionId: ID, purpose: "forecast", sourceUrl: "https://x", sourceLabel: "BCRP · PD04638PD", retrievedAt: 500, mime: "application/json", bytes: BCRP })).id;
  });

  const forecastFor = (over: Record<string, unknown> = {}) => forecast({ supportingEvidenceIds: [evidenceId], ...over });

  it("guarda el forecast validado con modelo y proveedor reales, la diferencia con el ancla y sin publicarlo", async () => {
    const run = await runAgent({ db, llm: llmReturning(forecastFor()), now }, ID, "forecast");
    expect(run).toMatchObject({ kind: "forecast", status: "forecast", model: "proveedor/modelo", provider: "ProveedorX", published: false, inputTokens: 100 });
    expect(run.output).toMatchObject({ probabilityBps: 6200, anchorDiffBps: 5000 - 3158 });
  });

  it("sin evidencia admitida se abstiene sin llamar al modelo", async () => {
    await db.query(`delete from evidence`);
    let called = false;
    const llm: LlmClient = { complete: async () => ((called = true), { text: "", model: "", provider: "", inputTokens: null, outputTokens: null }) };
    const run = await runAgent({ db, llm, now }, ID, "forecast");
    expect(run.status).toBe("abstain");
    expect(called).toBe(false);
    await expect(runAgent({ db, llm, now }, ID, "brief")).rejects.toThrow(/no hay evidencia/);
  });

  it("evidencia posterior al corte no entra: sin otra, se abstiene", async () => {
    const early = { db, llm: llmReturning(forecastFor()), now: () => 400 }; // la pieza se publicó en 500
    expect((await runAgent(early, ID, "forecast")).status).toBe("abstain");
  });

  it("una salida inválida o un rechazo quedan registrados como `error` y se relanzan", async () => {
    await expect(runAgent({ db, llm: llmReturning(forecastFor({ probabilityBps: 99_999 })), now }, ID, "forecast")).rejects.toBeInstanceOf(AiValidationError);
    const refusing: LlmClient = { complete: async () => Promise.reject(new LlmError("refusal", "no")) };
    await expect(runAgent({ db, llm: refusing, now }, ID, "forecast")).rejects.toMatchObject({ kind: "refusal" });
    const rows = await db.query<{ status: string; output: { error: string } }>(`select status, output from ai_runs order by created_at`);
    expect(rows.map((r) => [r.status, r.output.error])).toEqual([["error", "SCHEMA"], ["error", "refusal"]]);
  });

  it("no corre sobre una pregunta cerrada, inexistente o no abierta", async () => {
    await expect(runAgent({ db, llm: llmReturning(forecastFor()), now: () => spec().closesAt }, ID, "forecast")).rejects.toThrow(/cerró/);
    await expect(runAgent({ db, llm: llmReturning(""), now }, "00000000-0000-4000-8000-000000000999", "forecast")).rejects.toThrow(/no existe/);
    await db.query(`update questions set status = 'CANCELLED'`);
    await expect(runAgent({ db, llm: llmReturning(forecastFor()), now }, ID, "forecast")).rejects.toThrow(/CANCELLED/);
  });

  it("el brief se guarda sin probabilidades y solo lo ven todos tras publicarlo", async () => {
    const text = JSON.stringify({ items: [{ evidenceId, summary: "El dólar subió en la última semana.", bearing: "toward_yes" }], dataNotes: [], limitations: ["Solo 20 días."] });
    const run = await runAgent({ db, llm: llmReturning(text), now }, ID, "brief");
    expect(run.status).toBe("brief");
    expect(await getPublishedBrief(db, ID)).toBeNull();
    await publishAiRun(db, run.id);
    expect((await getPublishedBrief(db, ID))?.id).toBe(run.id);
    await expect(publishAiRun(db, run.id)).rejects.toThrow(/ya está publicada/);
    const bad = await runAgent({ db, llm: llmReturning(JSON.stringify({ items: [{ evidenceId, summary: "Probabilidad de 70 %", bearing: "toward_yes" }], dataNotes: [], limitations: [] })), now }, ID, "brief").catch((e: unknown) => e);
    expect(bad).toBeInstanceOf(AiValidationError);
  });

  it("la petición preparada trae el mismo prompt, esquema e ids admitidos que verá una corrida, sin guardar nada", async () => {
    const req = await prepareAgentRequest({ db, llm: llmReturning(""), now }, ID, "forecast");
    expect(req.schemaName).toBe("praev_thesis_output");
    expect(req.user).toContain(evidenceId);
    expect(req.bundle.map((b) => b.evidenceId)).toEqual([evidenceId]);
    expect(req.baselineBps).toBe(3158);
    expect(await db.query(`select id from ai_runs`)).toHaveLength(0);
    await expect(prepareAgentRequest({ db, llm: llmReturning(""), now: () => spec().closesAt }, ID, "forecast")).rejects.toThrow(/cerró/);
  });

  it("una salida entregada por el operador se valida igual y se guarda con el modelo declarado, nunca como OpenRouter", async () => {
    const llm = providedLlm({ text: forecastFor(), model: "claude-sonnet-5-5", provider: "Claude Code (sesión del operador)" });
    const run = await runAgent({ db, llm, now }, ID, "forecast");
    expect(run).toMatchObject({ status: "forecast", model: "claude-sonnet-5-5", provider: "Claude Code (sesión del operador)", inputTokens: null });
    const bad = providedLlm({ text: forecastFor({ supportingEvidenceIds: ["99999999-9999-4999-8999-999999999999"] }), model: "m", provider: "p" });
    await expect(runAgent({ db, llm: bad, now }, ID, "forecast")).rejects.toBeInstanceOf(AiValidationError);
  });

  it("el modo fixture produce una salida válida etiquetada como fixture", async () => {
    const run = await runAgent({ db, llm: fixtureLlm([evidenceId]), now }, ID, "forecast");
    expect(run).toMatchObject({ status: "forecast", provider: "fixture", model: "fixture-demo" });
    expect(String((run.output as { note: string }).note)).toMatch(/no es una predicción real/);
  });

  describe("sellado tras la revisión", () => {
    const AGENT = "GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK";
    class FakeChain implements ForecastChain {
      latest = 0;
      stored = new Map<string, string>();
      async latestSeq() {
        return this.latest;
      }
      async readForecast(_c: string, _f: string, seq: number) {
        const c = this.stored.get(String(seq));
        return c ? { commitment: c, submittedAt: 1 } : null;
      }
      async submitForecast(a: { seq: number; commitment: string }) {
        this.stored.set(String(a.seq), a.commitment);
        return { txHash: "ab".repeat(32), ledger: 1, submittedAt: 1 };
      }
    }

    it("firma con la cuenta del agente, guarda los bytes con source `agent` y publica la corrida", async () => {
      const run = await runAgent({ db, llm: llmReturning(forecastFor()), now }, ID, "forecast");
      const chain = new FakeChain();
      const done = await sealAgentRun({ db, chain, now }, run.id, AGENT);
      expect(done.txHash).toBe("ab".repeat(32));
      const [payload] = await db.query<{ source: string; address: string }>(`select source, address from thesis_payloads`);
      expect(payload).toEqual({ source: "agent", address: AGENT });
      const [published] = await db.query<{ published: boolean }>(`select published from ai_runs where id = $1::uuid`, [run.id]);
      expect(published!.published).toBe(true);
      await expect(sealAgentRun({ db, chain, now }, run.id, AGENT)).rejects.toThrow(/ya está publicada/);
    });

    it("no sella una abstención, un error ni un brief", async () => {
      await db.query(`delete from evidence`);
      const abstain = await runAgent({ db, llm: llmReturning(""), now }, ID, "forecast");
      await expect(sealAgentRun({ db, chain: new FakeChain(), now }, abstain.id, AGENT)).rejects.toThrow(/solo un forecast válido/);
      await expect(sealAgentRun({ db, chain: new FakeChain(), now }, "00000000-0000-4000-8000-000000000999", AGENT)).rejects.toThrow(/no existe/);
    });
  });
});

describe("brief expuesto por la API", () => {
  it("solo aparece el brief publicado, con su modelo y sin probabilidad", async () => {
    const { getQuestionApi } = await import("@/server/api/questions");
    const { insertAiRun } = await import("@/server/db/ai-runs");
    const db = await migratedDb();
    const deploymentId = await ensureDeployment(db, DEPLOYMENT);
    const s = fxDailySpec({ id: ID, date: "2026-12-02", threshold: "3.465", country: "PE", mode: "LIVE", curator: CURATOR, resolver: RESOLVER });
    const { bytes, specHash } = await hashQuestionSpec(s);
    await insertQuestion(db, { deploymentId, specBytes: bytes, specHash, status: "OPEN", createdTx: "ab".repeat(32) });
    const run = await insertAiRun(db, {
      questionId: ID, kind: "brief", model: "proveedor/modelo", provider: "ProveedorX", promptVersion: "v1", adapterVersion: "a1", cutoff: 10,
      inputTokens: null, outputTokens: null, status: "brief",
      output: { items: [{ evidenceId: E1, summary: "El dólar subió.", bearing: "toward_yes" }], dataNotes: [], limitations: ["Pocos datos."] },
    });
    expect((await getQuestionApi(db, deploymentId, ID)).brief).toBeNull();
    await publishAiRun(db, run.id);
    const brief = (await getQuestionApi(db, deploymentId, ID)).brief;
    expect(brief).toMatchObject({ model: "proveedor/modelo", provider: "ProveedorX", limitations: ["Pocos datos."] });
    expect(JSON.stringify(brief)).not.toMatch(/probabilityBps|%/);
  });
});

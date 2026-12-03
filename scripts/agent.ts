/**
 * Agente de IA (HU-33, HU-34, HU-49), solo desde la CLI del operador:
 *   npm run agent:brief    -- <questionId> [--fixture]    resumen de evidencia (sin probabilidad)
 *   npm run agent:forecast -- <questionId> [--fixture] [--yes]   rival de referencia
 * Sin clave de OpenRouter (ADR-040): `--print-request` muestra el prompt y el esquema exactos; quien
 * opera (p. ej. la sesión de Claude Code) escribe la salida en un archivo y la entrega con
 * `--from-file <ruta> --model <id> --provider <nombre>`. Pasa por las mismas validaciones.
 * Valida la salida, la guarda en `ai_runs`, la muestra y pide confirmación. El brief se publica
 * para todos los makers; el forecast se sella con la cuenta `agent`. `--fixture` solo se admite
 * en preguntas DEMO. Nunca hay una herramienta de firma al alcance del modelo.
 */
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

import { getQuestion } from "@/server/db/questions";
import { publishAiRun } from "@/server/db/ai-runs";
import { explorerTxUrl } from "@/lib/stellar/deployment";
import { buildBundle } from "@/server/ai/bundle";
import { fixtureLlm } from "@/server/ai/fixture";
import { openRouterClient } from "@/server/ai/llm";
import { providedLlm } from "@/server/ai/provided";
import { prepareAgentRequest, runAgent } from "@/server/ai/runner";
import { sealAgentRun } from "@/server/ai/seal";
import { keystoreForecastChain } from "@/server/stellar/forecast-chain";

import { openContext, reconcile, run } from "./lib/context";

async function confirm(text: string, yes: boolean): Promise<boolean> {
  if (yes) return true;
  if (!process.stdin.isTTY) throw new Error("sin terminal para confirmar: usa --yes de forma explícita");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(`${text} Escribe SI: `)).trim() === "SI";
  } finally {
    rl.close();
  }
}

run(async () => {
  const args = process.argv.slice(2);
  const [kind, questionId] = args;
  if ((kind !== "brief" && kind !== "forecast") || !questionId) throw new Error("uso: agent -- brief|forecast <questionId> [--fixture] [--yes]");
  const fixture = args.includes("--fixture");
  const yes = args.includes("--yes");
  const flag = (name: string) => {
    const i = args.indexOf(name);
    return i === -1 ? undefined : args[i + 1];
  };
  const fromFile = flag("--from-file");

  const ctx = await openContext();
  try {
    const question = await getQuestion(ctx.db, questionId);
    if (!question) throw new Error("la pregunta no existe");
    if (fixture && question.spec.mode !== "DEMO") throw new Error("--fixture solo se admite en preguntas DEMO");
    if (args.includes("--print-request")) {
      const req = await prepareAgentRequest({ db: ctx.db, llm: fixtureLlm([]), now: ctx.now }, questionId, kind);
      console.log(JSON.stringify({ questionId, kind, cutoff: req.cutoff, system: req.system, user: req.user, schemaName: req.schemaName, schema: req.schema, evidenceIds: req.bundle.map((b) => b.evidenceId) }, null, 2));
      return;
    }
    const model = fromFile ? flag("--model") : ctx.env.OPENROUTER_MODEL;
    const provider = flag("--provider");
    if (fromFile && (!model || !provider)) throw new Error("--from-file exige --model y --provider: la corrida se guarda con el modelo real que la produjo");
    if (fromFile && fixture) throw new Error("--from-file y --fixture no se combinan");
    const apiKey = ctx.env.OPENROUTER_API_KEY;
    if (!fixture && !fromFile && (!apiKey || !model)) throw new Error("faltan OPENROUTER_API_KEY y OPENROUTER_MODEL en .env.local (o usa --fixture en una pregunta DEMO)");
    const llm = fromFile
      ? providedLlm({ text: readFileSync(fromFile, "utf8"), model: model!, provider: provider! })
      : fixture
        ? fixtureLlm((await buildBundle(ctx.db, question.spec, ctx.now())).map((b) => b.evidenceId))
        : openRouterClient({ apiKey: apiKey!, model: model! });

    const result = await runAgent({ db: ctx.db, llm, now: ctx.now }, questionId, kind);
    console.log(`corrida ${result.id} · ${result.status} · modelo ${result.model} (${result.provider ?? "—"}) · tokens ${result.inputTokens ?? "—"}/${result.outputTokens ?? "—"}`);
    console.log(JSON.stringify(result.output, null, 2));
    if (result.status === "abstain") return void console.log("el agente se abstiene: no hay nada que firmar ni publicar");

    if (kind === "brief") {
      if (await confirm("¿Publicar este brief para todos los makers?", yes)) {
        await publishAiRun(ctx.db, result.id);
        console.log("brief publicado");
      }
      return;
    }
    if (!ctx.env.PRAEV_AGENT_ADDRESS) throw new Error("falta PRAEV_AGENT_ADDRESS");
    if (!(await confirm("¿Sellar esta tesis con la cuenta del agente?", yes))) return void console.log("no se firmó nada");
    const sealed = await sealAgentRun(
      {
        db: ctx.db,
        chain: keystoreForecastChain({ rpcUrl: ctx.env.STELLAR_RPC_URL, keyName: process.env.PRAEV_AGENT_KEY ?? "agent", forecaster: ctx.env.PRAEV_AGENT_ADDRESS }),
        now: ctx.now,
      },
      result.id,
      ctx.env.PRAEV_AGENT_ADDRESS,
    );
    const report = await reconcile(ctx);
    console.log(`tesis del rival sellada: ${explorerTxUrl(sealed.txHash)} (reconciliado: ${report.projected} evento(s))`);
  } finally {
    await ctx.sql.end();
  }
});

/**
 * Siembra el ciclo DEMO (HU-23):  npm run demo:seed [-- --minutes 15] [--bare]
 *
 * Crea una pregunta DEMO de lluvia que cierra en N minutos (15 por defecto) con
 * observación de 120 s, fija su ancla de control (5000 bps) y sella en testnet
 * dos tesis antes del cierre: A (cuenta técnica `demo_maker`, probabilidad 7000)
 * y B (rival de referencia, cuenta `agent`, 6000). Luego reconcilia para que la
 * app las muestre. Todo está etiquetado «Simulación técnica, no observación oficial».
 * Con `--bare` solo crea la pregunta (sin tesis): sirve para probar la firma con una wallet real.
 * Resolver después del cierre: npm run question:resolve -- <id> (con el fixture 12+16 mm).
 */
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";

import { generateSalt, type ThesisPayload } from "@/domain/forecasts/thesis";
import { precipitationSpec } from "@/domain/questions/templates/precipitation";
import { DEPLOYMENT, explorerTxUrl } from "@/lib/stellar/deployment";
import { runIndexer } from "@/server/chain/indexer";
import { setBaseline } from "@/server/db/baselines";
import { insertResolutionEvidence } from "@/server/db/resolution";
import { sealForecast } from "@/server/forecasts/seal";
import { createQuestion } from "@/server/questions/create";
import { Client } from "@/server/stellar/bindings";
import { keystoreForecastChain } from "@/server/stellar/forecast-chain";
import { keystoreQuestionChain } from "@/server/stellar/question-chain";

import { openContext, run } from "./lib/context";

function minutesArg(): number {
  const i = process.argv.indexOf("--minutes");
  if (i === -1) return 15;
  const n = Number(process.argv[i + 1]);
  if (!Number.isInteger(n) || n < 6 || n > 1440) throw new Error("--minutes debe ser un entero entre 6 y 1440");
  return n;
}

run(async () => {
  const ctx = await openContext();
  try {
    const now = ctx.now();
    const closesAt = now + minutesArg() * 60;
    const spec = precipitationSpec({
      id: randomUUID(),
      mode: "DEMO",
      thresholdMm: "25",
      closesAt,
      observationStart: closesAt,
      observationEnd: closesAt + 120,
      curator: DEPLOYMENT.curator,
      resolver: ctx.resolver,
    });

    const created = await createQuestion(
      {
        db: ctx.db,
        deploymentId: ctx.deploymentId,
        chain: keystoreQuestionChain({
          rpcUrl: ctx.env.STELLAR_RPC_URL,
          keyName: process.env.PRAEV_CURATOR_KEY ?? "curator",
          curator: DEPLOYMENT.curator,
        }),
        curator: DEPLOYMENT.curator,
        resolver: ctx.resolver,
        now: ctx.now,
      },
      spec,
    );
    await setBaseline(ctx.db, {
      questionId: spec.id,
      probabilityBps: 5000,
      method: "control",
      sampleSize: 0,
      fixedAt: ctx.now(),
    });
    // Evidencia fixture para el rival/brief de DEMO: etiquetada y sin un resultado.
    await insertResolutionEvidence(ctx.db, {
      questionId: spec.id,
      purpose: "forecast",
      sourceUrl: spec.source.url,
      sourceLabel: "Simulación técnica, no observación oficial",
      retrievedAt: ctx.now(),
      mime: "application/json",
      bytes: new TextEncoder().encode(
        JSON.stringify({ label: "Simulación técnica, no observación oficial", nota: "Lluvia ficticia de los últimos 7 días en mm: 0, 0, 2.5, 0, 6, 0.5, 3" }),
      ),
    });
    console.log(`pregunta ${spec.id} creada: ${explorerTxUrl(created.txHash ?? "")}`);

    const bare = process.argv.includes("--bare");
    const makers = bare ? [] : [
      { keyName: "demo_maker", kind: "human" as const, probabilityBps: 7000, note: "DEMO: tesis de prueba firmada con una cuenta técnica." },
      { keyName: "agent", kind: "agent" as const, probabilityBps: 6000, note: "DEMO: rival de referencia ficticio, no es una predicción real." },
    ];
    const sealed: { who: string; tx: string; commitment: string }[] = [];
    for (const maker of makers) {
      const forecaster = (await addressOf(maker.keyName)) as string;
      const thesis: ThesisPayload = {
        schema: "praev.thesis.v1",
        questionId: spec.id,
        forecaster,
        seq: 1,
        kind: maker.kind,
        probabilityBps: maker.probabilityBps,
        anchorBps: 5000,
        factors: [{ label: "Presión de lluvia en la sierra de Piura (fixture)", direction: "up" }],
        evidence: [],
        changeMyMind: "Una caída marcada de la humedad antes del cierre me haría bajar.",
        note: maker.note,
        informationCutoff: ctx.now() - 30,
        agent:
          maker.kind === "agent"
            ? { model: "fixture-demo", provider: "praev", promptVersion: "demo-v1" }
            : null,
        salt: generateSalt(),
      };
      const result = await sealForecast(
        {
          db: ctx.db,
          chain: keystoreForecastChain({ rpcUrl: ctx.env.STELLAR_RPC_URL, keyName: maker.keyName, forecaster }),
          now: ctx.now,
        },
        thesis,
      );
      sealed.push({ who: `${maker.kind}:${forecaster.slice(0, 6)}…`, tx: result.txHash, commitment: result.commitment });
      console.log(`tesis ${maker.kind} sellada: ${explorerTxUrl(result.txHash)}`);
    }

    const report = await runIndexer({
      db: ctx.db,
      deploymentId: ctx.deploymentId,
      contractId: DEPLOYMENT.contractId,
      deployLedger: DEPLOYMENT.deployLedger,
      source: ctx.server,
      parser: new Client({
        contractId: DEPLOYMENT.contractId,
        networkPassphrase: DEPLOYMENT.networkPassphrase,
        rpcUrl: ctx.env.STELLAR_RPC_URL,
      }),
    });
    writeFileSync(`questions/demo/${spec.id}-rain.json`, `${JSON.stringify(spec)}\n`);

    console.log(
      JSON.stringify(
        {
          id: spec.id,
          cierre: new Date(closesAt * 1000).toISOString(),
          resuelveDesde: new Date(spec.resolveAfter * 1000).toISOString(),
          tesisSelladas: sealed,
          indexador: { eventos: report.events, proyectados: report.projected, huérfanos: report.orphans },
          siguiente: `npm run question:resolve -- ${spec.id}  (tras ${new Date(spec.resolveAfter * 1000).toISOString()})`,
        },
        null,
        2,
      ),
    );
  } finally {
    await ctx.sql.end();
  }
});

async function addressOf(keyName: string): Promise<string> {
  const { execFileSync } = await import("node:child_process");
  if (!/^[a-z][a-z0-9_-]{0,31}$/.test(keyName)) throw new Error(`identidad inválida: ${keyName}`);
  return execFileSync("stellar", ["keys", "address", keyName], { encoding: "utf8" }).trim();
}

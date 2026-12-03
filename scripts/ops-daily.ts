/**
 * Operación diaria con un solo comando (HU-24, HU-25):
 *   npm run ops:daily [-- --dry-run] [--days 3] [--yes] [--skip-resolve] [--skip-publish]
 *
 *  1. Reconcilia la base con la cadena.
 *  2. Resuelve las preguntas vencidas (preview + confirmación; `--yes` firma las listas).
 *  3. Publica las preguntas LIVE que falten para los próximos N días con su ancla:
 *     tipo de cambio PE (días hábiles) y lluvia de Chulucanas (todos los días).
 * Sin `--yes` pide escribir SI antes de cada firma. `--dry-run` no firma ni publica nada.
 */
import { createInterface } from "node:readline/promises";

import { classify, nextBusinessDays, nextDays, suggestFxThreshold } from "@/domain/questions/daily-plan";
import { hashQuestionSpec } from "@/domain/questions/spec";
import { fxDailySpec } from "@/domain/questions/templates/fx-daily";
import { precipitationSpec } from "@/domain/questions/templates/precipitation";
import { DEPLOYMENT, explorerTxUrl } from "@/lib/stellar/deployment";
import { getQuestion } from "@/server/db/questions";
import { listResolvable } from "@/server/db/resolution";
import { localDate } from "@/server/oracle/fetchers";
import { executeResolution, prepareResolution } from "@/server/oracle/resolve";
import { liveQuestionExists, latestPublishedFx, limaMidnight } from "@/server/questions/daily";
import { persistAnchor, planAnchor } from "@/server/questions/anchor";
import { createQuestion } from "@/server/questions/create";
import { keystoreQuestionChain } from "@/server/stellar/question-chain";
import { keystoreResolutionChain } from "@/server/stellar/resolution-chain";

import { openContext, reconcile, run } from "./lib/context";

async function confirm(text: string, yes: boolean): Promise<boolean> {
  if (yes) return true;
  if (!process.stdin.isTTY) throw new Error("sin terminal para confirmar: usa --yes de forma explícita");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(`${text} Escribe SI para firmar: `)).trim() === "SI";
  } finally {
    rl.close();
  }
}

run(async () => {
  const args = process.argv.slice(2);
  const yes = args.includes("--yes");
  const dry = args.includes("--dry-run");
  const daysIndex = args.indexOf("--days");
  const days = daysIndex === -1 ? 3 : Number(args[daysIndex + 1]);
  if (!Number.isInteger(days) || days < 1 || days > 14) throw new Error("--days debe ser un entero entre 1 y 14");

  const ctx = await openContext();
  let failures = 0;
  try {
    console.log(`== reconciliación`);
    const first = await reconcile(ctx);
    console.log(`   ${first.events} evento(s), ${first.projected} nuevo(s), ${first.conflicts.length} conflicto(s)`);
    if (first.conflicts.length > 0) throw new Error("hay conflictos con la cadena: se detiene la operación");

    const chain = keystoreResolutionChain({ rpcUrl: ctx.env.STELLAR_RPC_URL, keyName: process.env.PRAEV_RESOLVER_KEY ?? "resolver", resolver: ctx.resolver });
    if (!args.includes("--skip-resolve")) {
      console.log(`== resolución de preguntas vencidas`);
      const ids = await listResolvable(ctx.db, ctx.deploymentId, await chain.ledgerTime());
      if (ids.length === 0) console.log("   ninguna vencida");
      const ports = { db: ctx.db, chain, fetch: { now: ctx.now } };
      for (const id of ids) {
        try {
          const q = await getQuestion(ctx.db, id);
          if (q?.spec.mode === "DEMO" && q.spec.subcategory !== "precipitation") {
            console.log(`   omitida ${id.slice(0, 8)}: pregunta DEMO de ${q.spec.subcategory} sin fixture (no se inventa uno)`);
            continue;
          }
          const p = await prepareResolution(ports, id);
          console.log(`   ${p.question.spec.title.slice(0, 80)}\n     → ${p.readiness}${p.result ? ` · ${p.result.outcome} (${p.result.reason})` : ` — ${p.note}`}`);
          if (p.readiness !== "ready" || dry) continue;
          if (!(await confirm(`     ¿Registrar ${p.action} (${p.result?.outcome})?`, yes))) continue;
          const done = await executeResolution(ports, p);
          console.log(`     ✔ ${done.action} confirmada: ${explorerTxUrl(done.txHash)}`);
        } catch (error) {
          failures += 1;
          console.error(`     ✘ ${id}: ${error instanceof Error ? error.message : error}`);
        }
      }
    }

    if (!args.includes("--skip-publish")) {
      console.log(`== publicación (próximos ${days} días)`);
      const today = localDate(ctx.now(), "America/Lima");
      const questionChain = keystoreQuestionChain({ rpcUrl: ctx.env.STELLAR_RPC_URL, keyName: process.env.PRAEV_CURATOR_KEY ?? "curator", curator: DEPLOYMENT.curator });
      const publish = async (spec: ReturnType<typeof fxDailySpec>, label: string) => {
        const plan = await planAnchor((await hashQuestionSpec(spec)).spec, { now: ctx.now });
        const result = await createQuestion(
          { db: ctx.db, deploymentId: ctx.deploymentId, chain: questionChain, curator: DEPLOYMENT.curator, resolver: ctx.resolver, now: ctx.now },
          spec,
        );
        await persistAnchor(ctx.db, spec, plan, ctx.now());
        console.log(`     ✔ ${label} · ancla ${plan.anchor.probabilityBps} bps (${plan.anchor.method}, n=${plan.anchor.sampleSize}) · ${result.txHash ? explorerTxUrl(result.txHash) : "ya on-chain"}`);
      };

      const fxLast = await latestPublishedFx(ctx.now());
      const threshold = suggestFxThreshold(fxLast.scaled, fxLast.scale);
      console.log(`   BCRP: último dato ${fxLast.date} → umbral sugerido ${threshold}`);
      for (const date of nextBusinessDays(today, days)) {
        const spec = fxDailySpec({ id: crypto.randomUUID(), date, threshold, country: "PE", mode: "LIVE", curator: DEPLOYMENT.curator, resolver: ctx.resolver });
        const item = classify({ kind: "fx_daily", date, exists: await liveQuestionExists(ctx.db, ctx.deploymentId, "fx_daily", spec.observationStart), closesAt: spec.closesAt, now: ctx.now() });
        console.log(`   tipo de cambio ${date}: ${item.reason}`);
        if (item.publishable && !dry) {
          try {
            await publish(spec, `tipo de cambio ${date} > ${threshold}`);
          } catch (error) {
            failures += 1;
            console.error(`     ✘ ${error instanceof Error ? error.message : error}`);
          }
        }
      }
      for (const date of nextDays(today, days)) {
        const start = limaMidnight(date);
        const item = classify({ kind: "precipitation", date, exists: await liveQuestionExists(ctx.db, ctx.deploymentId, "precipitation", start), closesAt: start, now: ctx.now() });
        console.log(`   lluvia Chulucanas ${date}: ${item.reason}`);
        if (item.publishable && !dry) {
          try {
            const spec = precipitationSpec({ id: crypto.randomUUID(), mode: "LIVE", thresholdMm: "1", closesAt: start, observationStart: start, observationEnd: start + 86_400, curator: DEPLOYMENT.curator, resolver: ctx.resolver });
            await publish(spec, `lluvia ${date} > 1 mm`);
          } catch (error) {
            failures += 1;
            console.error(`     ✘ ${error instanceof Error ? error.message : error}`);
          }
        }
      }
    }

    if (!dry) {
      const last = await reconcile(ctx);
      console.log(`== reconciliado: ${last.projected} evento(s) nuevo(s), ${last.conflicts.length} conflicto(s)`);
    }
    if (failures > 0) process.exit(1);
  } finally {
    await ctx.sql.end();
  }
});

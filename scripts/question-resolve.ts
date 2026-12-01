/**
 * Resuelve preguntas (HU-24):
 *   npm run question:resolve -- <questionId> [--yes] [--values 12,16]
 *   npm run question:resolve -- --due [--yes]        (lote: preguntas fx_daily vencidas)
 *
 * Comprueba el reloj del ledger, recupera la evidencia de la fuente declarada,
 * aplica la regla, muestra el preview (valor, umbral, resultado, fuente, hash) y
 * pide confirmación antes de firmar con la identidad `resolver` del keystore.
 * Sin datos suficientes espera; nunca improvisa una fuente. Sale con código ≠ 0
 * ante cualquier error; sin `--yes` exige una terminal para confirmar.
 */
import { createInterface } from "node:readline/promises";

import { explorerTxUrl } from "@/lib/stellar/deployment";
import { listResolvable } from "@/server/db/resolution";
import { executeResolution, type Preview, prepareResolution } from "@/server/oracle/resolve";
import { keystoreResolutionChain } from "@/server/stellar/resolution-chain";

import { openContext, reconcile, run } from "./lib/context";

const fmt = (n: number | null, scale: number) => (n === null ? "—" : (n / scale).toString());

function show(p: Preview) {
  const { spec } = p.question;
  console.log(`\n── ${spec.title}`);
  console.log(`   id ${p.question.id} · ${spec.mode} · reloj del ledger ${new Date(p.ledgerTime * 1000).toISOString()}`);
  console.log(`   estado: ${p.readiness} — ${p.note}`);
  if (!p.result) return;
  console.log(`   fuente:   ${spec.source.name} · ${spec.source.stationOrSeries}${spec.mode === "DEMO" ? "  (SIMULACIÓN TÉCNICA, no observación oficial)" : ""}`);
  console.log(`   regla:    ${spec.aggregation} > ${fmt(spec.thresholdScaled, spec.scale)} ${spec.unit}`);
  console.log(`   dato:     ${fmt(p.result.total, spec.scale)} ${spec.unit} (cobertura ${p.result.coveredSeconds}/${p.result.windowSeconds} s)`);
  console.log(`   resultado: ${p.result.outcome} — ${p.result.reason}`);
  if (p.evidenceHash) console.log(`   evidence_hash: ${p.evidenceHash}`);
}

async function confirm(question: string, assumeYes: boolean): Promise<boolean> {
  if (assumeYes) return true;
  if (!process.stdin.isTTY) throw new Error("sin terminal para confirmar: usa --yes de forma explícita");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(`${question} Escribe SI para firmar: `)).trim() === "SI";
  } finally {
    rl.close();
  }
}

run(async () => {
  const args = process.argv.slice(2);
  const yes = args.includes("--yes");
  const due = args.includes("--due");
  const valuesIndex = args.indexOf("--values");
  const demoValues = valuesIndex === -1 ? undefined : args[valuesIndex + 1]?.split(",");
  const valuesArg = valuesIndex === -1 ? undefined : args[valuesIndex + 1];
  const target = args.find((a) => !a.startsWith("--") && a !== valuesArg);
  if (!due && !target) throw new Error("uso: question:resolve -- <questionId> | --due  [--yes] [--values 12,16]");

  const ctx = await openContext();
  try {
    const chain = keystoreResolutionChain({
      rpcUrl: ctx.env.STELLAR_RPC_URL,
      keyName: process.env.PRAEV_RESOLVER_KEY ?? "resolver",
      resolver: ctx.resolver,
    });
    const ports = { db: ctx.db, chain, fetch: { now: ctx.now, demoValues } };
    const ids = due ? await listResolvable(ctx.db, ctx.deploymentId, await chain.ledgerTime(), "fx_daily") : [target!];
    if (ids.length === 0) console.log("no hay preguntas vencidas por resolver");

    let signed = 0;
    let failed = 0;
    for (const id of ids) {
      try {
        const preview = await prepareResolution(ports, id);
        show(preview);
        if (preview.readiness !== "ready") continue;
        if (!(await confirm(`¿Registrar ${preview.action} (${preview.result?.outcome}) en testnet?`, yes))) {
          console.log("   omitida por el operador");
          continue;
        }
        const done = await executeResolution(ports, preview);
        signed += 1;
        console.log(`   ✔ ${done.action} confirmada (SUCCESS, ledger ${done.ledger}): ${explorerTxUrl(done.txHash)}`);
      } catch (error) {
        failed += 1;
        console.error(`   ✘ ${id}: ${error instanceof Error ? error.message : error}`);
      }
    }
    if (signed > 0) {
      const report = await reconcile(ctx);
      console.log(`\nreconciliado: ${report.projected} evento(s) proyectado(s), ${report.conflicts.length} conflicto(s)`);
    }
    if (failed > 0) process.exit(1);
  } finally {
    await ctx.sql.end();
  }
});

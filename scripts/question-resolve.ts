/**
 * Resuelve preguntas (HU-24):
 *   npm run question:resolve -- <questionId> [--yes] [--values 12,16]
 *   npm run question:resolve -- --due [--yes]        (lote: preguntas fx_daily vencidas)
 *   npm run question:resolve -- <questionId> --observed 0|1 --evidence <archivo>
 *     Pregunta binaria sin adaptador: 1 = el hecho ocurrió, 0 = no.
 *
 * Comprueba el reloj del ledger, recupera la evidencia de la fuente declarada,
 * aplica la regla, muestra el preview (valor, umbral, resultado, fuente, hash) y
 * pide confirmación antes de firmar con la identidad `resolver` del keystore.
 * Sin datos suficientes espera; nunca improvisa una fuente. Sale con código ≠ 0
 * ante cualquier error; sin `--yes` exige una terminal para confirmar.
 */
import { readFileSync } from "node:fs";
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
  const flagValue = (name: string) => {
    const index = args.indexOf(name);
    return index === -1 ? undefined : args[index + 1];
  };
  const valuesArg = flagValue("--values");
  const observedArg = flagValue("--observed");
  const evidenceArg = flagValue("--evidence");
  const demoValues = valuesArg?.split(",");
  const consumed = new Set([valuesArg, observedArg, evidenceArg].filter((value): value is string => value !== undefined));
  const target = args.find((a) => !a.startsWith("--") && !consumed.has(a));
  if (!due && !target) throw new Error("uso: question:resolve -- <questionId> | --due  [--yes] [--values 12,16] [--observed 0|1 --evidence archivo]");
  if ((observedArg === undefined) !== (evidenceArg === undefined)) {
    throw new Error("--observed y --evidence van juntos");
  }
  const manual =
    observedArg === undefined
      ? undefined
      : (() => {
          if (observedArg !== "0" && observedArg !== "1") throw new Error("--observed admite solo 0 o 1");
          if (!evidenceArg) throw new Error("--evidence exige la ruta del archivo");
          return { value: Number(observedArg) as 0 | 1, bytes: new Uint8Array(readFileSync(evidenceArg)), mime: "application/octet-stream" };
        })();

  const ctx = await openContext();
  try {
    const chain = keystoreResolutionChain({
      rpcUrl: ctx.env.STELLAR_RPC_URL,
      keyName: process.env.PRAEV_RESOLVER_KEY ?? "resolver",
      resolver: ctx.resolver,
    });
    const ports = { db: ctx.db, chain, fetch: { now: ctx.now, demoValues, manual } };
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

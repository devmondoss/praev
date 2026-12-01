/**
 * Simula una wallet para probar la firma humana de punta a punta en testnet:
 *   npm run wallet:sim -- <questionId> <identidad-del-keystore> [--bps 6500]
 * Hace lo mismo que el navegador: prepare (servidor) → firma con la identidad del
 * keystore de stellar-cli (como lo haría la wallet) → submit → espera el estado →
 * reconcilia. La identidad no puede ser el curador ni el resolvedor.
 */
import { execFileSync } from "node:child_process";

import { generateSalt } from "@/domain/forecasts/thesis";
import { explorerTxUrl } from "@/lib/stellar/deployment";
import { preparePorts } from "@/server/forecasts/ports";
import { prepareForecast, submitSigned, transactionState } from "@/server/forecasts/prepare";
import { getServerEnv } from "@/server/env";
import { signWithKeystore } from "@/server/stellar/submit";

import { openContext, reconcile, run } from "./lib/context";

run(async () => {
  const [questionId, keyName] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (!questionId || !keyName) throw new Error("uso: wallet:sim -- <questionId> <identidad> [--bps 6500]");
  const bpsIndex = process.argv.indexOf("--bps");
  const bps = bpsIndex === -1 ? 6500 : Number(process.argv[bpsIndex + 1]);
  if (!/^[a-z][a-z0-9_-]{0,31}$/.test(keyName)) throw new Error("identidad inválida");
  const forecaster = execFileSync("stellar", ["keys", "address", keyName], { encoding: "utf8" }).trim();

  const ctx = await openContext();
  try {
    getServerEnv(); // valida el entorno como lo haría la app
    const ports = preparePorts(ctx.db, ctx.deploymentId);
    const [{ n }] = await ctx.db.query<{ n: unknown }>(
      `select count(*) as n from forecasts where question_id = $1::uuid and address = $2`,
      [questionId, forecaster],
    );
    const prepared = await prepareForecast(ports, {
      schema: "praev.thesis.v1",
      questionId,
      forecaster,
      seq: Number(n) + 1,
      kind: "human",
      probabilityBps: bps,
      anchorBps: 5000,
      factors: [{ label: "Prueba de firma con una wallet simulada", direction: "up" }],
      evidence: [],
      changeMyMind: "Una prueba técnica: no cambio de opinión.",
      note: "DEMO: tesis firmada por wallet-sim.",
      informationCutoff: ctx.now() - 30,
      agent: null,
      salt: generateSalt(),
    });
    console.log(`preparada: intent ${prepared.intentId}, vence ${new Date(prepared.expiresAt * 1000).toISOString()}`);
    const signedXdr = await signWithKeystore(prepared.unsignedXdr, keyName);
    const submitted = await submitSigned(ports, { intentId: prepared.intentId, signedXdr });
    console.log(`submit: ${submitted.state} ${explorerTxUrl(submitted.txHash)}`);
    let state = submitted.state === "confirmed" ? "confirmed" : "pending";
    for (let i = 0; i < 20 && state === "pending"; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      state = (await transactionState(ports, submitted.txHash)).state;
    }
    const report = await reconcile(ctx);
    console.log(JSON.stringify({ estado: state, compromiso: prepared.commitment, proyectados: report.projected, conflictos: report.conflicts.length }, null, 2));
    if (state !== "confirmed") process.exit(1);
  } finally {
    await ctx.sql.end();
  }
});

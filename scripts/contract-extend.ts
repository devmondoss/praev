/**
 * Renueva el TTL de la instancia del contrato y de su Wasm (ADR-020):  npm run contract:extend
 * Firma con la identidad `curator` del keystore (la clave no entra en este proceso). La red limita
 * cada extensión a ~6 meses; con testnet se piden 30 días (≈ 518 400 ledgers de 5 s) por encima
 * del mínimo de la evaluación del 5–7 dic. Hacer el 4 dic antes de entregar.
 */
import { execFileSync } from "node:child_process";

import { DEPLOYMENT } from "@/lib/stellar/deployment";

const LEDGERS = "535680"; // ≈ 31 días a 5 s por ledger

function run(args: string[]): string {
  return execFileSync("stellar", [...args, "--source-account", process.env.PRAEV_CURATOR_KEY ?? "curator", "--network", "testnet", "--ledgers-to-extend", LEDGERS], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

try {
  console.log(`instancia ${DEPLOYMENT.contractId}`);
  console.log(`  nuevo vencimiento (ledger): ${run(["contract", "extend", "--id", DEPLOYMENT.contractId, "--durability", "persistent"])}`);
  console.log(`Wasm ${DEPLOYMENT.wasmHash}`);
  console.log(`  nuevo vencimiento (ledger): ${run(["contract", "extend", "--wasm-hash", DEPLOYMENT.wasmHash, "--durability", "persistent"])}`);
} catch (error) {
  const stderr = (error as { stderr?: string }).stderr;
  console.error(stderr?.trim() || (error instanceof Error ? error.message : error));
  process.exit(1);
}

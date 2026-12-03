import "server-only";

import { spawn } from "node:child_process";

import type { OpsRunner } from "./scheduler";
import { sanitizeTail } from "./state";

export const OPS_TIMEOUT_MS = 10 * 60 * 1000;

/**
 * Ejecuta exactamente el mismo comando que el operador en la terminal (`npm run ops:daily`):
 * reconcilia, resuelve lo vencido y publica por delante. `--yes` solo en las corridas reales;
 * la simulación usa `--dry-run` y no firma nada. La salida se guarda sin secretos y recortada.
 */
export const spawnOpsDaily: OpsRunner = (mode) =>
  new Promise((resolve) => {
    const args = ["run", "ops:daily", "--", mode === "dry-run" ? "--dry-run" : "--yes"];
    const child = spawn("npm", args, { cwd: process.cwd(), env: process.env, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    const collect = (chunk: Buffer) => {
      output = (output + chunk.toString("utf8")).slice(-60_000);
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    const timer = setTimeout(() => child.kill("SIGTERM"), OPS_TIMEOUT_MS);
    child.on("error", (error) => {
      clearTimeout(timer);
      resolve({ ok: false, exitCode: null, tail: sanitizeTail(`no se pudo iniciar npm: ${error.message}`) });
    });
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      const tail = sanitizeTail(signal ? `${output}\nterminada por ${signal} (tiempo máximo ${OPS_TIMEOUT_MS / 60000} min)` : output);
      resolve({ ok: code === 0, exitCode: code, tail });
    });
  });

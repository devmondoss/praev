import "server-only";

import { localOpsEnabled } from "./guard";
import { spawnOpsDaily } from "./runner";
import { createOpsScheduler, type OpsScheduler } from "./scheduler";
import { fileOpsStore } from "./store";

const TICK_MS = 60_000;
const STARTUP_DELAY_MS = 30_000;

type Holder = { scheduler?: OpsScheduler; started?: boolean };
const holder = ((globalThis as { __praevOps?: Holder }).__praevOps ??= {});

/** El planificador único del proceso (sobrevive a la recarga en caliente). */
export function opsScheduler(): OpsScheduler {
  holder.scheduler ??= createOpsScheduler({ store: fileOpsStore(), runner: spawnOpsDaily, now: () => Math.floor(Date.now() / 1000) });
  return holder.scheduler;
}

/**
 * Arranca la revisión periódica solo si la operación local está habilitada. Se llama una vez al
 * iniciar el servidor (instrumentation.ts): a los 30 s revisa si ya toca y luego cada minuto.
 */
export function startLocalOps(env: NodeJS.ProcessEnv = process.env): boolean {
  if (!localOpsEnabled(env) || holder.started) return false;
  holder.started = true;
  const check = () => {
    opsScheduler()
      .tick()
      .catch((error) => console.error("[ops] revisión fallida:", error instanceof Error ? error.message : error));
  };
  setTimeout(check, STARTUP_DELAY_MS).unref();
  setInterval(check, TICK_MS).unref();
  console.log("[ops] operación local habilitada: corre ops:daily mientras esta app esté encendida y la opción activada (/operacion)");
  return true;
}

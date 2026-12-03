import { type LastRun, nextRunAt, type OpsInterval, type OpsState, type RunMode } from "./state";

export type OpsStore = { read(): OpsState; write(state: OpsState): void };
export type RunResult = { ok: boolean; exitCode: number | null; tail: string[] };
export type OpsRunner = (mode: RunMode) => Promise<RunResult>;

export type OpsStatus = {
  enabled: boolean;
  intervalHours: OpsInterval;
  running: RunMode | null;
  lastRun: LastRun | null;
  lastDryRun: LastRun | null;
  nextRunAt: number | null;
  now: number;
};

export class OpsBusyError extends Error {
  constructor() {
    super("ya hay una ejecución en curso");
    this.name = "OpsBusyError";
  }
}

/**
 * Planificador de la operación local. Vive dentro del proceso de la app: si el servidor está
 * encendido y la opción activada, corre `ops:daily` cuando toca; si está apagado, no pasa nada.
 * Una sola ejecución a la vez, y un fallo cuenta como intento (no se reintenta en bucle).
 */
export function createOpsScheduler(deps: { store: OpsStore; runner: OpsRunner; now: () => number }) {
  let running: RunMode | null = null;

  const status = (): OpsStatus => {
    const state = deps.store.read();
    const now = deps.now();
    return { ...state, running, nextRunAt: nextRunAt(state, now), now };
  };

  async function run(mode: RunMode): Promise<LastRun> {
    if (running) throw new OpsBusyError();
    running = mode;
    const startedAt = deps.now();
    try {
      let result: RunResult;
      try {
        result = await deps.runner(mode);
      } catch (error) {
        result = { ok: false, exitCode: null, tail: [error instanceof Error ? error.message : "error al ejecutar"] };
      }
      const lastRun: LastRun = { mode, startedAt, finishedAt: deps.now(), ok: result.ok, exitCode: result.exitCode, tail: result.tail };
      // Una simulación se guarda aparte: no cuenta como la corrida del día ni retrasa la siguiente automática.
      const state = deps.store.read();
      deps.store.write(mode === "dry-run" ? { ...state, lastDryRun: lastRun } : { ...state, lastRun });
      return lastRun;
    } finally {
      running = null;
    }
  }

  return {
    status,
    run,
    /** Revisión periódica: corre si está activada, nada está en curso y ya toca. */
    async tick(): Promise<boolean> {
      if (running) return false;
      const state = deps.store.read();
      const due = nextRunAt(state, deps.now());
      if (due === null || due > deps.now()) return false;
      await run("auto");
      return true;
    },
    configure(patch: { enabled?: boolean; intervalHours?: OpsInterval }): OpsStatus {
      const state = deps.store.read();
      deps.store.write({ ...state, ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}), ...(patch.intervalHours ? { intervalHours: patch.intervalHours } : {}) });
      return status();
    },
  };
}
export type OpsScheduler = ReturnType<typeof createOpsScheduler>;

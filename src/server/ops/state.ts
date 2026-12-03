import { z } from "zod";

/** Intervalos permitidos (horas) para la corrida automática mientras la app esté encendida. */
export const OPS_INTERVALS = [1, 3, 6, 12, 24] as const;
export type OpsInterval = (typeof OPS_INTERVALS)[number];

export const RUN_MODES = ["auto", "manual", "dry-run"] as const;
export type RunMode = (typeof RUN_MODES)[number];

const lastRunSchema = z.object({
  mode: z.enum(RUN_MODES),
  startedAt: z.number().int().nonnegative(),
  finishedAt: z.number().int().nonnegative(),
  ok: z.boolean(),
  exitCode: z.number().int().nullable(),
  tail: z.array(z.string().max(400)).max(120),
});

export const opsStateSchema = z.object({
  enabled: z.boolean(),
  intervalHours: z.union([z.literal(1), z.literal(3), z.literal(6), z.literal(12), z.literal(24)]),
  lastRun: lastRunSchema.nullable(),
  /** Última simulación (`--dry-run`): se muestra, pero no cuenta como la corrida del día. */
  lastDryRun: lastRunSchema.nullable(),
});
export type OpsState = z.infer<typeof opsStateSchema>;
export type LastRun = z.infer<typeof lastRunSchema>;

export const DEFAULT_STATE: OpsState = { enabled: false, intervalHours: 6, lastRun: null, lastDryRun: null };

/** Un archivo ausente, ilegible o inválido vuelve al estado por defecto (desactivado): nunca firma por error. */
export function parseOpsState(text: string | null): OpsState {
  if (!text) return { ...DEFAULT_STATE };
  try {
    const raw = JSON.parse(text) as Record<string, unknown>;
    const parsed = opsStateSchema.safeParse({ lastDryRun: null, ...raw });
    return parsed.success ? parsed.data : { ...DEFAULT_STATE };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

/** Instante (s) en que toca la próxima corrida automática; `null` si está desactivada. Sin corrida previa, ya toca. */
export function nextRunAt(state: OpsState, now: number): number | null {
  if (!state.enabled) return null;
  if (!state.lastRun) return now;
  return state.lastRun.startedAt + state.intervalHours * 3600;
}

const SECRET_PATTERNS: [RegExp, string][] = [
  [/\bS[A-Z2-7]{55}\b/g, "[clave oculta]"], // semilla secreta de Stellar
  [/postgres(?:ql)?:\/\/\S+/gi, "[url de base oculta]"],
  [/\bsk-[A-Za-z0-9_-]{16,}\b/g, "[clave oculta]"],
];

/** Últimas líneas de la salida, sin secuencias ANSI y sin cadenas con forma de secreto. */
export function sanitizeTail(output: string, maxLines = 100): string[] {
  return output
    .replace(/\x1b\[[0-9;]*[A-Za-z]/g, "")
    .split(/\r?\n/)
    .map((line) => SECRET_PATTERNS.reduce((acc, [re, label]) => acc.replace(re, label), line).slice(0, 400))
    .filter((line) => line.trim() !== "")
    .slice(-maxLines);
}

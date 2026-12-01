/**
 * Plan diario de publicación (HU-25): qué preguntas LIVE deberían existir en los próximos
 * días y con qué umbral. Puro y determinista: la base y la red las consulta el script.
 * Los feriados no se conocen por regla: el curador mantiene esta lista (05-data-sources).
 */
export const PE_NON_PUBLISHING_DAYS: readonly string[] = ["2026-12-08", "2026-12-25", "2027-01-01"];

const DAY = 86_400_000;

/** `YYYY-MM-DD` → día de la semana UTC (0 = domingo). */
function weekday(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

export function isBusinessDay(date: string, holidays: readonly string[] = PE_NON_PUBLISHING_DAYS): boolean {
  const d = weekday(date);
  return d !== 0 && d !== 6 && !holidays.includes(date);
}

/** Las próximas `count` fechas hábiles estrictamente posteriores a `from`. */
export function nextBusinessDays(from: string, count: number, holidays: readonly string[] = PE_NON_PUBLISHING_DAYS): string[] {
  const out: string[] = [];
  for (let d = addDays(from, 1); out.length < count; d = addDays(d, 1)) if (isBusinessDay(d, holidays)) out.push(d);
  return out;
}

/** Las próximas `count` fechas (cualquier día) estrictamente posteriores a `from`. */
export function nextDays(from: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(from, i + 1));
}

/**
 * Umbral de tipo de cambio cerca del último dato publicado: el siguiente múltiplo de 0,005 por
 * encima (3,4601 → «3.465»), para que la incertidumbre sea real y el umbral sea legible.
 * `lastScaled` y `scale` en la escala de la spec (10^k, k ≥ 3).
 */
export function suggestFxThreshold(lastScaled: number, scale: number): string {
  if (!Number.isSafeInteger(lastScaled) || lastScaled <= 0) throw new Error("último valor inválido");
  const perThousandth = scale / 1000;
  if (!Number.isInteger(perThousandth) || perThousandth < 1) throw new Error("la escala debe tener al menos 3 decimales");
  const thousandths = Math.floor(lastScaled / perThousandth);
  const next = (Math.floor(thousandths / 5) + 1) * 5;
  return `${Math.floor(next / 1000)}.${String(next % 1000).padStart(3, "0")}`;
}

export type PlannedQuestion = {
  kind: "fx_daily" | "precipitation";
  /** Fecha local (Lima) del periodo observado. */
  date: string;
  exists: boolean;
  /** Se puede publicar ahora (faltan al menos `minLeadSeconds` para el cierre). */
  publishable: boolean;
  reason: string;
};

/** Decide qué se publica: ya existe → nada; cierre demasiado cerca → se salta con razón. */
export function classify(input: {
  kind: PlannedQuestion["kind"];
  date: string;
  exists: boolean;
  closesAt: number;
  now: number;
  minLeadSeconds?: number;
}): PlannedQuestion {
  const lead = input.minLeadSeconds ?? 600;
  if (input.exists) return { kind: input.kind, date: input.date, exists: true, publishable: false, reason: "ya publicada" };
  if (input.closesAt - input.now < lead) {
    return { kind: input.kind, date: input.date, exists: false, publishable: false, reason: `cierra en menos de ${lead / 60} min: ya no se puede publicar` };
  }
  return { kind: input.kind, date: input.date, exists: false, publishable: true, reason: "por publicar" };
}

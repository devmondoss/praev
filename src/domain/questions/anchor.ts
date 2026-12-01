/**
 * Ancla histórica `anchor.v1` (HU-46, 04-domain/06-consensus, ADR-025).
 *
 * Para `fx_daily`: de los últimos 250 valores publicados, fracción en que el
 * valor `h` días hábiles después superó al valor base en al menos lo que exige
 * el umbral desde el último dato publicado. Es una frecuencia histórica, no una
 * predicción: se fija ANTES del cierre, se guarda con su muestra y nunca se
 * recalcula. Con menos de 30 pares se usa el control de 5000 bps, etiquetado.
 */
export const ANCHOR_METHOD = "anchor.v1";
export const ANCHOR_CONTROL_BPS = 5000;
export const ANCHOR_MIN_SAMPLE = 30;
export const ANCHOR_LOOKBACK = 250;

export type SeriesPoint = { date: string; value: number | null };

export type Anchor = {
  probabilityBps: number;
  /** `anchor.v1` o `control` si la muestra es insuficiente. */
  method: "anchor.v1" | "control";
  sampleSize: number;
  horizon: number;
  base: { date: string; value: number } | null;
  /** Variación (escala de la spec) que el umbral exige desde el valor base. */
  requiredChange: number | null;
};

/** Días hábiles (lun–vie) estrictamente después de `from` y hasta `to` inclusive. Los feriados no se conocen. */
export function businessDaysBetween(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) throw new Error("fecha inválida");
  let count = 0;
  for (let t = start + 86_400_000; t <= end; t += 86_400_000) {
    const day = new Date(t).getUTCDay();
    if (day !== 0 && day !== 6) count += 1;
  }
  return count;
}

export function anchorFxDaily(input: {
  /** Serie en orden ascendente por fecha; `null` = `n.d.` (no se cuenta como día publicado). */
  series: readonly SeriesPoint[];
  thresholdScaled: number;
  observedDate: string;
}): Anchor {
  const published = input.series.filter((p): p is { date: string; value: number } => p.value !== null);
  const control = (partial: Partial<Anchor> = {}): Anchor => ({
    probabilityBps: ANCHOR_CONTROL_BPS,
    method: "control",
    sampleSize: 0,
    horizon: 0,
    base: null,
    requiredChange: null,
    ...partial,
  });
  const last = published.at(-1);
  if (!last) return control();

  const horizon = Math.max(1, businessDaysBetween(last.date, input.observedDate));
  const requiredChange = input.thresholdScaled - last.value;
  const window = published.slice(-ANCHOR_LOOKBACK);
  let hits = 0;
  let pairs = 0;
  for (let i = 0; i + horizon < window.length; i++) {
    pairs += 1;
    if (window[i + horizon]!.value - window[i]!.value > requiredChange) hits += 1;
  }
  const base = { date: last.date, value: last.value };
  if (pairs < ANCHOR_MIN_SAMPLE) return control({ sampleSize: pairs, horizon, base, requiredChange });
  return {
    probabilityBps: Math.round((hits * 10_000) / pairs),
    method: "anchor.v1",
    sampleSize: pairs,
    horizon,
    base,
    requiredChange,
  };
}

/**
 * `anchor.v1` para `precipitation`: fracción de las ventanas de la misma duración que
 * superaron el umbral en el historial de la estación. Las ventanas se alinean con la de
 * la pregunta (mismo desfase dentro del día) y solo cuentan las que tienen TODAS sus horas
 * publicadas: un hueco no es lluvia cero. Con menos de 30 ventanas completas, control de 5000.
 */
export function anchorPrecipitation(input: {
  /** Intervalos horarios publicados `[start, end)` con valor en la escala de la spec. */
  observations: readonly { start: number; end: number; value: number | null }[];
  thresholdScaled: number;
  observationStart: number;
  observationEnd: number;
}): Anchor {
  const duration = input.observationEnd - input.observationStart;
  const control = (sampleSize: number): Anchor => ({
    probabilityBps: ANCHOR_CONTROL_BPS,
    method: "control",
    sampleSize,
    horizon: 0,
    base: null,
    requiredChange: null,
  });
  if (duration <= 0 || duration % 3600 !== 0) return control(0);
  const byStart = new Map<number, number>();
  for (const o of input.observations) {
    if (o.value !== null && o.end - o.start === 3600) byStart.set(o.start, o.value);
  }
  if (byStart.size === 0) return control(0);
  const first = Math.min(...byStart.keys());
  const last = Math.max(...byStart.keys()) + 3600;
  // Primera ventana alineada con la pregunta dentro del historial.
  const offset = ((input.observationStart - first) % duration + duration) % duration;
  let windows = 0;
  let hits = 0;
  for (let start = first + offset; start + duration <= last; start += duration) {
    let sum = 0;
    let complete = true;
    for (let t = start; t < start + duration; t += 3600) {
      const v = byStart.get(t);
      if (v === undefined) {
        complete = false;
        break;
      }
      sum += v;
    }
    if (!complete) continue;
    windows += 1;
    if (sum > input.thresholdScaled) hits += 1;
  }
  if (windows < ANCHOR_MIN_SAMPLE) return control(windows);
  return {
    probabilityBps: Math.round((hits * 10_000) / windows),
    method: "anchor.v1",
    sampleSize: windows,
    horizon: 0,
    base: null,
    requiredChange: null,
  };
}

/**
 * Serie oficial reciente de una pregunta para el gráfico del detalle (HU-28): los últimos
 * valores publicados por la misma fuente que resolverá, y el umbral. Puro: solo da forma a los
 * datos ya guardados como evidencia; nunca inventa un punto.
 */
import { parseBcrpSeries } from "@/domain/oracle/adapters/bcrp";
import { parseSenamhi } from "@/domain/oracle/adapters/senamhi";
import type { QuestionSpec } from "@/domain/questions/spec";
import { PRECIPITATION_SCALE, PRECIPITATION_STATIONS } from "@/domain/questions/templates/precipitation";

export type SeriesPoint = { label: string; value: number };
export type QuestionSeries = {
  kind: "line" | "bars";
  title: string;
  unit: string;
  /** Valores y umbral en la escala de la spec. */
  scale: number;
  threshold: number;
  points: SeriesPoint[];
};

const MAX_POINTS = 21;

/** `2026-11-25` → `25/11`. */
const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Tipo de cambio: los últimos valores publicados (los `n.d.` no se grafican). */
export function fxSeries(bytes: Uint8Array, spec: QuestionSpec): QuestionSeries | null {
  const points = parseBcrpSeries(bytes, spec.scale)
    .filter((p): p is { date: string; value: number } => p.value !== null)
    .slice(-MAX_POINTS)
    .map((p) => ({ label: shortDate(p.date), value: p.value }));
  if (points.length < 2) return null;
  return { kind: "line", title: `${spec.source.name} · ${spec.source.stationOrSeries}`, unit: spec.unit, scale: spec.scale, threshold: spec.thresholdScaled, points };
}

/** Lluvia: suma diaria (día de Lima) solo de los días con las 24 horas publicadas; un día con huecos no se grafica como cero. */
export function rainSeries(chunks: readonly Uint8Array[], spec: QuestionSpec): QuestionSeries | null {
  const station = Object.values(PRECIPITATION_STATIONS).find((s) => spec.source.stationOrSeries.startsWith(s.wigos));
  if (!station) return null;
  const hours = new Map<number, number>();
  for (const bytes of chunks) {
    for (const o of parseSenamhi(bytes, { stationId: station.wigos, variable: station.variable, scale: PRECIPITATION_SCALE })) {
      if (o.value !== null) hours.set(o.start, o.value);
    }
  }
  if (hours.size === 0) return null;
  const days = new Map<string, { sum: number; n: number }>();
  for (const [start, v] of hours) {
    const day = new Date((start - 5 * 3600) * 1000).toISOString().slice(0, 10);
    const cur = days.get(day) ?? { sum: 0, n: 0 };
    cur.sum += v;
    cur.n += 1;
    days.set(day, cur);
  }
  const points = [...days.entries()]
    .filter(([, d]) => d.n === 24)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-MAX_POINTS)
    .map(([day, d]) => ({ label: shortDate(day), value: d.sum }));
  if (points.length < 2) return null;
  return { kind: "bars", title: `${spec.source.name} · ${station.label}, lluvia diaria completa`, unit: "mm", scale: PRECIPITATION_SCALE, threshold: spec.thresholdScaled, points };
}

/** Geometría del gráfico en un viewBox de 320×140: devuelve coordenadas listas para SVG. */
export function plot(series: QuestionSeries, width = 320, height = 140, pad = { l: 8, r: 8, t: 10, b: 18 }) {
  const values = [...series.points.map((p) => p.value), series.threshold];
  const min = series.kind === "bars" ? 0 : Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const y = (v: number) => pad.t + innerH - ((v - min) / span) * innerH;
  const n = series.points.length;
  const x = (i: number) => (series.kind === "bars" ? pad.l + ((i + 0.5) * innerW) / n : pad.l + (i * innerW) / (n - 1));
  return {
    width,
    height,
    thresholdY: y(series.threshold),
    points: series.points.map((p, i) => ({ ...p, x: x(i), y: y(p.value) })),
    barWidth: Math.max(2, innerW / n - 2),
    baseY: y(min),
    path: series.points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" "),
  };
}

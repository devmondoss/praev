import { parseScaled } from "../decimal";
import { extractJsonDocument } from "./json-document";
import type { Observation } from "../rule";

const MONTHS: Record<string, number> = {
  ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12,
};

const MONTH_TOKEN = "(Ene|Feb|Mar|Abr|May|Jun|Jul|Ago|Sep|Set|Oct|Nov|Dic)";

/** `dd.Mmm.yy` (día) o `Mmm.yyyy` (mes, anclado al día 1) → `YYYY-MM-DD`. */
export function parseBcrpDate(name: string): string {
  const trimmed = name.trim();
  const daily = new RegExp(`^(\\d{1,2})\\.${MONTH_TOKEN}\\.(\\d{2})$`, "i").exec(trimmed);
  if (daily) {
    const month = MONTHS[daily[2]!.toLowerCase()];
    if (!month) throw new Error(`fecha BCRP inválida: ${JSON.stringify(name)}`);
    return `${2000 + Number(daily[3])}-${String(month).padStart(2, "0")}-${daily[1]!.padStart(2, "0")}`;
  }
  const monthly = new RegExp(`^${MONTH_TOKEN}\\.(\\d{4})$`, "i").exec(trimmed);
  if (monthly) {
    const month = MONTHS[monthly[1]!.toLowerCase()];
    if (!month) throw new Error(`fecha BCRP inválida: ${JSON.stringify(name)}`);
    return `${monthly[2]}-${String(month).padStart(2, "0")}-01`;
  }
  throw new Error(`fecha BCRP inválida: ${JSON.stringify(name)}`);
}

/** `Dic.2026` dentro de `stationOrSeries`, o null si la serie es diaria. */
export function bcrpPeriodName(stationOrSeries: string): string | null {
  const match = new RegExp(`\\b${MONTH_TOKEN}\\.(\\d{4})\\b`, "i").exec(stationOrSeries);
  if (!match) return null;
  const month = match[1]!.slice(0, 1).toUpperCase() + match[1]!.slice(1).toLowerCase();
  return `${month}.${match[2]}`;
}

/** La API de series del BCRP: `…/series/api/{código}/json`. */
export function isBcrpSeriesUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname === "estadisticas.bcrp.gob.pe" && /^\/estadisticas\/series\/api\/[A-Za-z0-9]+\/json\/?$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

function monthBounds(periodName: string): { start: string; end: string } {
  const match = new RegExp(`^${MONTH_TOKEN}\\.(\\d{4})$`, "i").exec(periodName);
  const month = match ? MONTHS[match[1]!.toLowerCase()] : undefined;
  if (!match || !month) throw new Error(`periodo BCRP inválido: ${JSON.stringify(periodName)}`);
  const year = Number(match[2]);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, "0");
  return { start: `${year}-${mm}-01`, end: `${year}-${mm}-${String(last).padStart(2, "0")}` };
}

/**
 * URL que hay que pedirle a la API. Una serie diaria pide el día observado.
 * Una serie con mes en el rótulo (`PN01271PM · Dic.2026`) pide ese mes: la
 * ventana de la pregunta es cuando se publica, no el periodo del dato.
 */
export function bcrpQuery(
  spec: { source: { url: string; stationOrSeries: string }; observationStart: number; timezone: string },
): { url: string; periodName: string | null; localDate: string } {
  const base = spec.source.url.replace(/\/$/, "");
  const localDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: spec.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(spec.observationStart * 1000));
  const periodName = bcrpPeriodName(spec.source.stationOrSeries);
  if (!periodName) return { url: `${base}/${localDate}/${localDate}`, periodName: null, localDate };
  const bounds = monthBounds(periodName);
  return { url: `${base}/${bounds.start}/${bounds.end}`, periodName, localDate };
}

/**
 * Observaciones de la serie BCRP (HU-44) a partir de los BYTES crudos de la API.
 * Cada periodo del día pedido es un intervalo [observationStart, observationEnd);
 * `n.d.` es faltante (nunca cero). El número se lee como texto, nunca como float:
 * la API publica hasta 14 decimales aunque declare 3. Un día repetido produce
 * dos observaciones y la regla lo invalida por solape.
 */
export function parseBcrp(
  bytes: Uint8Array,
  opts: { localDate: string; scale: number; observationStart: number; observationEnd: number; periodName?: string | null },
): Observation[] {
  const json = extractJsonDocument(bytes);
  const periods = (json as { periods?: unknown }).periods;
  if (!Array.isArray(periods)) throw new Error("respuesta BCRP sin `periods`");

  const wanted = opts.periodName?.trim().toLowerCase();
  const out: Observation[] = [];
  for (const period of periods as { name?: unknown; values?: unknown }[]) {
    if (typeof period.name !== "string" || !Array.isArray(period.values) || period.values.length !== 1) {
      throw new Error("periodo BCRP con forma inesperada");
    }
    if (wanted) {
      if (period.name.trim().toLowerCase() !== wanted) continue;
    } else if (parseBcrpDate(period.name) !== opts.localDate) continue;
    const raw = period.values[0];
    if (typeof raw !== "string") throw new Error("valor BCRP no es texto");
    out.push({
      start: opts.observationStart,
      end: opts.observationEnd,
      value: raw === "n.d." ? null : parseScaled(raw, opts.scale),
    });
  }
  return out;
}

/** Toda la serie de la respuesta (ascendente por fecha), para el ancla histórica. `n.d.` es `null`. */
export function parseBcrpSeries(bytes: Uint8Array, scale: number): { date: string; value: number | null }[] {
  const json = extractJsonDocument(bytes);
  const periods = (json as { periods?: unknown }).periods;
  if (!Array.isArray(periods)) throw new Error("respuesta BCRP sin `periods`");
  return (periods as { name?: unknown; values?: unknown }[])
    .map((p) => {
      if (typeof p.name !== "string" || !Array.isArray(p.values) || p.values.length !== 1 || typeof p.values[0] !== "string") {
        throw new Error("periodo BCRP con forma inesperada");
      }
      return { date: parseBcrpDate(p.name), value: p.values[0] === "n.d." ? null : parseScaled(p.values[0], scale) };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

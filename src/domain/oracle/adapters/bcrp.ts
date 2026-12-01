import { parseScaled } from "../decimal";
import { extractJsonDocument } from "./json-document";
import type { Observation } from "../rule";

const MONTHS: Record<string, number> = {
  ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12,
};

/** `dd.Mmm.yy` (meses en español) → `YYYY-MM-DD`. */
export function parseBcrpDate(name: string): string {
  const m = /^(\d{1,2})\.([A-Za-zñÑ]{3})\.(\d{2})$/.exec(name.trim());
  const month = m ? MONTHS[m[2]!.toLowerCase()] : undefined;
  if (!m || !month) throw new Error(`fecha BCRP inválida: ${JSON.stringify(name)}`);
  return `${2000 + Number(m[3])}-${String(month).padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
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
  opts: { localDate: string; scale: number; observationStart: number; observationEnd: number },
): Observation[] {
  const json = extractJsonDocument(bytes);
  const periods = (json as { periods?: unknown }).periods;
  if (!Array.isArray(periods)) throw new Error("respuesta BCRP sin `periods`");

  const out: Observation[] = [];
  for (const period of periods as { name?: unknown; values?: unknown }[]) {
    if (typeof period.name !== "string" || !Array.isArray(period.values) || period.values.length !== 1) {
      throw new Error("periodo BCRP con forma inesperada");
    }
    if (parseBcrpDate(period.name) !== opts.localDate) continue;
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

import { normalizeFloat } from "../decimal";
import type { Observation } from "../rule";

/**
 * Observaciones horarias de SENAMHI WIS2 (HU-44) a partir de los bytes crudos
 * del GeoJSON. Cada feature es un intervalo `[h-1, h)` (`phenomenonTime`);
 * se conserva solo la variable y la estación pedidas, en `kg m-2` (= mm). Se
 * normaliza el ruido de coma flotante a la escala (0,1 mm). Las horas que la
 * fuente no publicó no aparecen: la regla las detecta como huecos.
 */
export function parseSenamhi(
  bytes: Uint8Array,
  opts: { stationId: string; variable: string; scale: number },
): Observation[] {
  const json: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  const features = (json as { features?: unknown }).features;
  if (!Array.isArray(features)) throw new Error("respuesta SENAMHI sin `features`");

  const out: Observation[] = [];
  for (const feature of features as { properties?: Record<string, unknown> }[]) {
    const p = feature.properties;
    if (!p || p.wigos_station_identifier !== opts.stationId || p.name !== opts.variable) continue;
    if (p.units !== "kg m-2") throw new Error(`unidad inesperada de SENAMHI: ${String(p.units)}`);
    const [from, to] = String(p.phenomenonTime).split("/");
    const start = Date.parse(from ?? "") / 1000;
    const end = Date.parse(to ?? "") / 1000;
    if (!Number.isFinite(start) || !Number.isFinite(end)) throw new Error(`phenomenonTime inválido: ${String(p.phenomenonTime)}`);
    out.push({ start, end, value: typeof p.value === "number" ? normalizeFloat(p.value, opts.scale) : null });
  }
  return out;
}

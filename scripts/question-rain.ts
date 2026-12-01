/**
 * Genera la spec de una pregunta de lluvia diaria desde la plantilla (HU-25):
 *   npm run question:rain -- --date 2026-12-02 --threshold 1 [--station chulucanas]
 * La ventana es el día completo en hora de Lima y la pregunta cierra a las 00:00 de ese día.
 * Escribe questions/live/<fecha>-rain-<estación>.json; no la publica (eso es question:create).
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { loadEnvConfig } from "@next/env";

import { PRECIPITATION_STATIONS, type PrecipitationStationId, precipitationSpec } from "@/domain/questions/templates/precipitation";
import { canonicalString } from "@/lib/hash";
import { parseServerEnv } from "@/lib/env";
import { DEPLOYMENT } from "@/lib/stellar/deployment";

function main() {
  loadEnvConfig(process.cwd());
  const { values } = parseArgs({
    options: {
      date: { type: "string" },
      threshold: { type: "string" },
      station: { type: "string", default: "chulucanas" },
      out: { type: "string" },
    },
    strict: true,
  });
  if (!values.date || !values.threshold) throw new Error("faltan --date YYYY-MM-DD y --threshold N[.N] (mm)");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date)) throw new Error("--date debe ser YYYY-MM-DD");
  if (!Object.hasOwn(PRECIPITATION_STATIONS, values.station)) throw new Error(`estación desconocida: ${values.station}`);
  const env = parseServerEnv(process.env);
  if (!env.PRAEV_RESOLVER_ADDRESS) throw new Error("falta PRAEV_RESOLVER_ADDRESS en el entorno");

  // Lima no tiene horario de verano: -05:00 todo el año.
  const start = Date.parse(`${values.date}T00:00:00-05:00`) / 1000;
  if (!Number.isFinite(start)) throw new Error("fecha inválida");
  const spec = precipitationSpec({
    id: crypto.randomUUID(),
    mode: "LIVE",
    station: values.station as PrecipitationStationId,
    thresholdMm: values.threshold,
    closesAt: start,
    observationStart: start,
    observationEnd: start + 86_400,
    curator: DEPLOYMENT.curator,
    resolver: env.PRAEV_RESOLVER_ADDRESS,
  });
  const out = values.out ?? path.join("questions", "live", `${values.date}-rain-${values.station}.json`);
  if (existsSync(out)) throw new Error(`${out} ya existe: no se sobrescribe una spec`);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, `${canonicalString(spec)}\n`);
  console.log(`${out}\n${spec.title}\nid ${spec.id} · cierra ${new Date(spec.closesAt * 1000).toISOString()}`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

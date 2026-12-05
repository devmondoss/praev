import { parseQuestionSpec, QUESTION_SCHEMA, type QuestionSpec } from "../spec";
import { scaleDecimal } from "./fx-daily";

/**
 * Plantilla `precipitation` (04-domain/12-categories): «¿La lluvia acumulada en
 * {estación} entre {inicio} y {fin} superará {umbral} mm?». Regla `sum` con
 * `partial_yes_else_invalidate` (ADR-023): una suma parcial que ya supera el
 * umbral prueba SÍ; si no, un intervalo faltante invalida. Escala 10 = 0,1 mm,
 * la resolución de SENAMHI.
 */
export const PRECIPITATION_SCALE = 10;

const PET_TIME = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const stamp = (unix: number) => `${PET_TIME.format(new Date(unix * 1000)).replace(/\./g, "")} PET`;

export type PrecipitationInput = {
  id: string;
  mode: "LIVE" | "DEMO";
  /** Umbral en mm con un decimal como máximo, p. ej. «25» o «12.5». */
  thresholdMm: string;
  closesAt: number;
  observationStart: number;
  observationEnd: number;
  /** Por defecto, el fin de la observación (más la latencia de la fuente en LIVE). */
  resolveAfter?: number;
  /** Por defecto, 7 días después de `resolveAfter`. */
  resolveBy?: number;
  curator: string;
  resolver: string;
};

const DEMO_STATION = {
  label: "la estación de prueba",
  region: "Piura",
  seriesId: "demo-station",
};

/** Colección WIS2 horaria de SENAMHI: intervalos `[h-1, h)` en UTC, unidad `kg m-2` (= mm). */
const SENAMHI_HOURLY = {
  url: "https://wis.senamhi.gob.pe/oapi/collections/urn:wmo:md:pe-senamhi:synop-hourly/items",
  variable: "total_precipitation_or_total_water_equivalent",
  /** SENAMHI publica con menos de 1 h de latencia; se da 1 h tras el fin de la ventana. */
  publishLagSeconds: 3600,
} as const;

/**
 * Estaciones de la misma colección WIS2. Chulucanas es la que tiene GO (ADR-023);
 * las demás son las que nombra el catálogo, con el mismo identificador, variable y URL.
 */
export const PRECIPITATION_STATIONS = {
  chulucanas: { label: "Chulucanas (Piura)", short: "Chulucanas", region: "Piura", wigos: "0-604-1-08602104", ...SENAMHI_HOURLY },
  canchaque: { label: "Canchaque (Piura)", short: "Canchaque", region: "Piura", wigos: "0-604-1-09601402", ...SENAMHI_HOURLY },
  lancones: { label: "Lancones (Piura)", short: "Lancones", region: "Piura", wigos: "0-604-1-07610101", ...SENAMHI_HOURLY },
  tinajones: { label: "Tinajones (Lambayeque)", short: "Tinajones", region: "Lambayeque", wigos: "0-604-1-10575101", ...SENAMHI_HOURLY },
  von_humboldt: {
    label: "Von Humboldt, La Molina (Lima)",
    short: "Von Humboldt",
    region: "Lima",
    wigos: "0-604-1-15465004",
    ...SENAMHI_HOURLY,
  },
  puno: { label: "Puno", short: "Puno", region: "Puno", wigos: "0-604-1-28390302", ...SENAMHI_HOURLY },
  sicuani: { label: "Sicuani (Cusco)", short: "Sicuani", region: "Cusco", wigos: "0-604-1-26422204", ...SENAMHI_HOURLY },
} as const;

export type PrecipitationStationId = keyof typeof PRECIPITATION_STATIONS;

export function precipitationSpec(input: PrecipitationInput & { station?: PrecipitationStationId }): QuestionSpec {
  const live = input.mode === "LIVE";
  const threshold = scaleDecimal(input.thresholdMm, 1);
  const station = live ? PRECIPITATION_STATIONS[input.station ?? "chulucanas"] : null;
  const resolveAfter = input.resolveAfter ?? input.observationEnd + (station?.publishLagSeconds ?? 0);
  const resolveBy = input.resolveBy ?? resolveAfter + 7 * 86_400;
  const where = station ? station.label : DEMO_STATION.label;
  const title = `${live ? "" : "DEMO: "}¿La lluvia acumulada en ${where} entre ${stamp(input.observationStart)} y ${stamp(input.observationEnd)} superará ${input.thresholdMm.replace(".", ",")} mm?`;

  return parseQuestionSpec({
    schema: QUESTION_SCHEMA,
    id: input.id,
    mode: input.mode,
    title,
    category: "climate_environment",
    subcategory: "precipitation",
    country: "PE",
    region: station ? station.region : DEMO_STATION.region,
    beneficiaries: [live ? "Agricultores y productores de Chulucanas (Piura)" : "Agricultores y pobladores de la zona de prueba"],
    humanImpact: live ? "" : "Simulación técnica, no observación oficial.",
    economicImpact: live ? "Quien cosecha, riega o protege cultivos y caminos decide si actúa antes de la lluvia o espera." : "",
    decisionContext: live
      ? "Cosechar, regar o proteger antes de la ventana o esperar a ver si llueve."
      : "Decidir si se protege la cosecha o se espera: ejemplo de demostración.",
    relevance: "standard",
    relevanceReason: live
      ? "Decisión agrícola con plazo corto y una estación oficial que publica cada hora."
      : "Pregunta DEMO con ventana corta para probar el ciclo completo en testnet.",
    referenceThresholdBps: null,
    source: station
      ? {
          name: "SENAMHI",
          url: station.url,
          dataset: "WIS2 synop-hourly · precipitación total (kg m-2 = mm)",
          stationOrSeries: `${station.wigos} · ${station.short}`,
        }
      : {
          name: "Fixture praev",
          url: `urn:praev:fixture:rain-${input.id.slice(0, 8)}`,
          dataset: "Simulación técnica, no observación oficial",
          stationOrSeries: DEMO_STATION.seriesId,
        },
    unit: "mm",
    operator: "gt",
    thresholdScaled: threshold, // ya en décimas de mm
    scale: PRECIPITATION_SCALE,
    closesAt: input.closesAt,
    observationStart: input.observationStart,
    observationEnd: input.observationEnd,
    resolveAfter,
    resolveBy,
    timezone: "America/Lima",
    aggregation: "sum",
    missingPolicy: "partial_yes_else_invalidate",
    revisionPolicy: "first_eligible_publication",
    resolver: input.resolver,
    curator: input.curator,
    requester: null,
  });
}

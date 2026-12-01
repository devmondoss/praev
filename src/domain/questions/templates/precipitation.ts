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
  /** Por defecto, el fin de la observación. */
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

export function precipitationSpec(input: PrecipitationInput): QuestionSpec {
  if (input.mode !== "DEMO") {
    throw new Error("la plantilla de lluvia LIVE exige el adaptador de SENAMHI (HU-44); por ahora solo DEMO");
  }
  const threshold = scaleDecimal(input.thresholdMm, 1);
  const resolveAfter = input.resolveAfter ?? input.observationEnd;
  const resolveBy = input.resolveBy ?? resolveAfter + 7 * 86_400;
  const station = DEMO_STATION;

  return parseQuestionSpec({
    schema: QUESTION_SCHEMA,
    id: input.id,
    mode: input.mode,
    title: `DEMO: ¿La lluvia acumulada en ${station.label} entre ${stamp(input.observationStart)} y ${stamp(input.observationEnd)} superará ${input.thresholdMm.replace(".", ",")} mm?`,
    category: "climate_environment",
    subcategory: "precipitation",
    country: "PE",
    region: station.region,
    beneficiaries: ["Agricultores y pobladores de la zona de prueba"],
    humanImpact: "Simulación técnica, no observación oficial.",
    economicImpact: "",
    decisionContext: "Decidir si se protege la cosecha o se espera: ejemplo de demostración.",
    relevance: "standard",
    relevanceReason: "Pregunta DEMO con ventana corta para probar el ciclo completo en testnet.",
    referenceThresholdBps: null,
    source: {
      name: "Fixture praev",
      url: `urn:praev:fixture:rain-${input.id.slice(0, 8)}`,
      dataset: "Simulación técnica, no observación oficial",
      stationOrSeries: station.seriesId,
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

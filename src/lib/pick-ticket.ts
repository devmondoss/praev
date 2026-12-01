/**
 * Modelo del boleto de pick (01-product/09-pick-ticket, ADR-035). Puro y
 * compartido: no lee la base ni la red.
 *
 * El boleto es el recibo de una tesis sellada. Mientras está sellada solo
 * muestra lo que ya es público en la cadena (pregunta, maker, versión, ledger,
 * compromiso); la probabilidad y los factores aparecen solo con la tesis
 * revelada, que el servidor entrega después del cierre (ADR-026).
 */
import { CATEGORIES, type CategoryId } from "@/domain/questions/categories";
import type { QuestionSpec } from "@/domain/questions/spec";
import type { ThesisPayload } from "@/domain/forecasts/thesis";
import { isHash32Hex } from "@/lib/hash";

export type PickTicketInput = {
  question: Pick<
    QuestionSpec,
    "id" | "mode" | "title" | "category" | "subcategory" | "country" | "region" | "source" | "closesAt"
  >;
  forecaster: string;
  seq: number;
  kind: ThesisPayload["kind"];
  /** `SHA256(c14n(ThesisPayload))` sellado en la cadena. */
  commitment: string;
  /** Ledger de la transacción confirmada; `null` si aún no se confirmó. */
  ledger: number | null;
  txHash: string | null;
  /** Tesis abierta y verificada; `null` mientras está sellada. */
  revealed: ThesisPayload | null;
};

export type PickTicketField = {
  /** Clave corta del esquema, en minúsculas (línea superior de la etiqueta). */
  key: string;
  label: string;
  value: string;
  /** Lectura completa para lectores de pantalla cuando `value` es un símbolo. */
  spoken?: string;
};

export type PickTicketModel = {
  state: "sealed" | "revealed";
  demo: boolean;
  glyph: string;
  subtitle: string;
  title: string;
  place: string;
  source: { name: string; series: string };
  closes: { day: string; month: string; time: string; iso: string };
  fields: PickTicketField[];
  footer: { label: string; value: string }[];
  commitment: string;
  bars: Bar[];
  txHash: string | null;
  note: string;
};

export type Bar = { x: number; width: number };

/** Palabra grande del boleto por subcategoría; si no hay, la primera palabra de la macro. */
const SUBCATEGORY: Record<string, { glyph: string; subtitle: string }> = {
  fx_daily: { glyph: "FX", subtitle: "Tipo de cambio" },
  inflation_monthly: { glyph: "IPC", subtitle: "Inflación" },
  precipitation: { glyph: "LLUVIA", subtitle: "Precipitación" },
};

const COUNTRY = new Intl.DisplayNames(["es"], { type: "region" });

function countryLabel(code: string): string {
  if (code === "XX") return "Sin país";
  try {
    return COUNTRY.of(code) ?? code;
  } catch {
    return code;
  }
}

const PARTS = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Cierre en hora de Lima partido en día, mes y hora: «01», «DIC», «18:00». */
export function closesParts(unixSeconds: number): PickTicketModel["closes"] {
  const date = new Date(unixSeconds * 1000);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    PARTS.formatToParts(date).find((p) => p.type === type)?.value ?? "";
  return {
    day: part("day"),
    month: part("month").replace(/\./g, "").toUpperCase(),
    time: `${part("hour")}:${part("minute")}`,
    iso: date.toISOString(),
  };
}

/** «GABC…WXYZ»: cuatro y cuatro, suficiente para reconocerla sin ocupar la fila. */
export function shortId(value: string, head = 4, tail = 4): string {
  return value.length <= head + tail + 1 ? value : `${value.slice(0, head)}…${value.slice(-tail)}`;
}

/** 7000 bps → «70%»; 6250 → «62,5%». Nunca redondea a un valor distinto del sellado. */
export function formatBps(bps: number): string {
  const pct = bps / 100;
  return `${Number.isInteger(pct) ? pct : pct.toFixed(2).replace(/0$/, "").replace(".", ",")}%`;
}

/**
 * Código de barras determinista a partir del compromiso: cada nibble fija el
 * ancho de una barra (1–3) y del hueco siguiente (1–2). Es decorativo; el
 * compromiso completo se muestra como texto y enlaza a la prueba.
 */
export function barcodeBars(commitment: string): Bar[] {
  if (!isHash32Hex(commitment)) throw new Error("compromiso inválido: se esperan 64 hex");
  const bars: Bar[] = [];
  let x = 0;
  for (const char of commitment) {
    const n = Number.parseInt(char, 16);
    const width = 1 + (n & 3) / 1.5;
    bars.push({ x, width });
    x += width + 1 + ((n >> 2) & 1);
  }
  return bars;
}

export function pickTicketModel(input: PickTicketInput): PickTicketModel {
  const { question, revealed } = input;
  if (revealed !== null) {
    const same =
      revealed.questionId === question.id && revealed.forecaster === input.forecaster && revealed.seq === input.seq;
    if (!same) throw new Error("la tesis revelada no corresponde a esa pregunta, maker o versión");
  }

  const known = SUBCATEGORY[question.subcategory];
  const macro = Object.hasOwn(CATEGORIES, question.category)
    ? CATEGORIES[question.category as CategoryId].label
    : question.category;
  const state = revealed === null ? "sealed" : "revealed";
  const sealedValue = { value: "▮▮", spoken: "sellada hasta el cierre" };

  const fields: PickTicketField[] = [
    { key: "seq", label: "Versión", value: String(input.seq) },
    { key: "mode", label: "Modo", value: question.mode },
    {
      key: "kind",
      label: "Autor",
      value: input.kind === "human" ? "H" : "IA",
      spoken: input.kind === "human" ? "persona" : "agente de IA",
    },
    input.ledger === null
      ? { key: "ledger", label: "Ledger", value: "—", spoken: "sin confirmar" }
      : { key: "ledger", label: "Ledger", value: String(input.ledger) },
    revealed === null
      ? { key: "p", label: "Probab.", ...sealedValue, spoken: `probabilidad ${sealedValue.spoken}` }
      : { key: "p", label: "Probab.", value: formatBps(revealed.probabilityBps) },
    revealed === null
      ? { key: "factors", label: "Factores", ...sealedValue, spoken: `factores ${sealedValue.spoken}` }
      : { key: "factors", label: "Factores", value: String(revealed.factors.length) },
  ];

  return {
    state,
    demo: question.mode === "DEMO",
    glyph: known?.glyph ?? macro.split(/\s+/)[0].toUpperCase(),
    subtitle: known?.subtitle ?? macro,
    title: question.title,
    place: question.region ? `${question.region}, ${countryLabel(question.country)}` : countryLabel(question.country),
    source: { name: question.source.name, series: question.source.stationOrSeries },
    closes: closesParts(question.closesAt),
    fields,
    footer: [
      { label: "Maker", value: shortId(input.forecaster, 4, 3) },
      { label: "Hash", value: shortId(input.commitment, 4, 4) },
      { label: "Red", value: "Testnet" },
      { label: "Tx", value: input.txHash ? shortId(input.txHash, 4, 4) : "Pendiente" },
    ],
    commitment: input.commitment,
    bars: barcodeBars(input.commitment),
    txHash: input.txHash,
    note: state === "sealed" ? "Sellada · se revela al cierre" : "Revelada al cierre · verificable",
  };
}

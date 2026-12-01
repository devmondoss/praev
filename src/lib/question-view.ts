/**
 * Textos y formatos del detalle de pregunta (01-product/06-question-screen).
 * Puro: sin red ni base. Nunca inventa un número: lo que no se conoce es `null`.
 */
import type { QuestionSpec } from "@/domain/questions/spec";

/** Un valor en la escala de la spec como decimal legible: 346500000000000 con escala 10^14 → «3,465». */
export function formatScaled(value: number, scale: number): string {
  const decimals = Math.round(Math.log10(scale));
  if (10 ** decimals !== scale) throw new Error(`escala inválida: ${scale}`);
  const negative = value < 0;
  const digits = String(Math.abs(value)).padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = digits.slice(digits.length - decimals).replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${fraction ? `,${fraction}` : ""}`;
}

/** Regla de resolución en lenguaje llano, para el bloque expandible. */
export function describeRule(spec: QuestionSpec): string[] {
  const threshold = `${formatScaled(spec.thresholdScaled, spec.scale)} ${spec.unit}`;
  const lines =
    spec.aggregation === "single"
      ? [`Se compara el valor único que ${spec.source.name} publica para el periodo observado con ${threshold}.`]
      : [`Se suman los intervalos que ${spec.source.name} publica durante la ventana de observación y se compara la suma con ${threshold}.`];
  lines.push("Gana SÍ solo si el valor es estrictamente mayor que el umbral; la igualdad es NO.");
  lines.push(
    spec.missingPolicy === "partial_yes_else_invalidate"
      ? "Si faltan datos: una suma parcial que ya supera el umbral prueba SÍ; si no, la pregunta se invalida. Un dato faltante nunca se cuenta como NO."
      : "Si falta el dato, la pregunta se invalida: un dato faltante nunca se cuenta como NO.",
  );
  lines.push(
    spec.mode === "DEMO"
      ? "DEMO: se resuelve con un fixture etiquetado «Simulación técnica, no observación oficial»; no cuenta en rankings reales."
      : `La resolución usa solo ${spec.source.name} (${spec.source.stationOrSeries}), nunca una fuente predictiva.`,
  );
  return lines;
}

/** `G…ABCD` para listas: la dirección completa va en el enlace al explorador. */
export function shortAddress(address: string): string {
  return address.length > 12 ? `${address.slice(0, 5)}…${address.slice(-4)}` : address;
}

/** Ancla en porcentaje con un decimal, p. ej. 3158 → «31,6 %». Es una frecuencia histórica, no un pronóstico. */
export function formatBpsPercent(bps: number): string {
  return `${(bps / 100).toFixed(1).replace(".", ",")} %`;
}

export const ANCHOR_METHOD_LABEL: Record<string, string> = {
  "anchor.v1": "frecuencia histórica",
  control: "control sin historial suficiente",
};

/** Nombre del archivo del recibo de sellado. */
export function receiptFileName(questionId: string, seq: number): string {
  return `praev-recibo-${questionId.slice(0, 8)}-v${seq}.json`;
}

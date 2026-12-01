/**
 * Regla de resolución genérica `sum` / `single` (HU-12, ADR-023, 04-domain/09-oracle).
 * Pura: recibe observaciones ya normalizadas a enteros en la escala de la spec
 * y devuelve el resultado con la razón. Un error de datos NUNCA se vuelve un NO.
 */
export type Observation = {
  /** Inicio del intervalo [start, end) en Unix s. */
  start: number;
  end: number;
  /** Valor en la escala de la spec; `null` = faltante (`n.d.`). */
  value: number | null;
};

export type RuleSpec = {
  aggregation: "sum" | "single";
  thresholdScaled: number;
  missingPolicy: "invalidate" | "partial_yes_else_invalidate";
  observationStart: number;
  observationEnd: number;
};

export type RuleOutcome = "YES" | "NO" | "INVALID";

/** Por qué un resultado es INVALID: `missing` puede cambiar si la fuente publica más tarde. */
export type InvalidKind = "missing" | "overlap" | "out_of_window" | "malformed";

export type RuleResult = {
  outcome: RuleOutcome;
  invalidKind: InvalidKind | null;
  reason: string;
  /** Suma (o valor único) conocida, en la escala de la spec; `null` si no hay ninguna. */
  total: number | null;
  /** Segundos de la ventana con un valor presente / segundos de la ventana. */
  coveredSeconds: number;
  windowSeconds: number;
};

const invalid = (
  kind: InvalidKind,
  reason: string,
  total: number | null,
  coveredSeconds: number,
  windowSeconds: number,
): RuleResult => ({ outcome: "INVALID", invalidKind: kind, reason, total, coveredSeconds, windowSeconds });

export function evaluateRule(spec: RuleSpec, observations: readonly Observation[]): RuleResult {
  const windowSeconds = spec.observationEnd - spec.observationStart;
  if (windowSeconds <= 0) return invalid("malformed", "ventana de observación vacía", null, 0, 0);

  for (const o of observations) {
    if (!(o.start < o.end)) return invalid("malformed", "intervalo con fin ≤ inicio", null, 0, windowSeconds);
    if (o.value !== null && (!Number.isSafeInteger(o.value) || o.value < 0)) {
      return invalid("malformed", "valor no entero o negativo", null, 0, windowSeconds);
    }
  }
  // Lo que cae del todo fuera de la ventana no cuenta; lo que la cruza es un error de la fuente.
  const inside = observations.filter((o) => o.end > spec.observationStart && o.start < spec.observationEnd);
  if (inside.some((o) => o.start < spec.observationStart || o.end > spec.observationEnd)) {
    return invalid("out_of_window", "un intervalo cruza el borde de la ventana de observación", null, 0, windowSeconds);
  }

  const sorted = [...inside].sort((a, b) => a.start - b.start || a.end - b.end);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i]!.start < sorted[i - 1]!.end) {
      return invalid("overlap", "intervalos solapados o duplicados", null, 0, windowSeconds);
    }
  }

  const present = sorted.filter((o): o is Observation & { value: number } => o.value !== null);
  const coveredSeconds = present.reduce((n, o) => n + (o.end - o.start), 0);
  const total = present.length === 0 ? null : present.reduce((n, o) => n + o.value, 0);
  const complete = coveredSeconds === windowSeconds && sorted.length > 0 && present.length === sorted.length;

  if (spec.aggregation === "single") {
    // Un único valor que cubre toda la ventana; cualquier otra cosa es dato faltante.
    if (!complete || present.length !== 1) {
      return invalid("missing", "no hay un valor publicado para el periodo", total, coveredSeconds, windowSeconds);
    }
    const value = present[0]!.value;
    return {
      outcome: value > spec.thresholdScaled ? "YES" : "NO",
      invalidKind: null,
      reason: value > spec.thresholdScaled ? "valor > umbral" : "valor ≤ umbral (la igualdad es NO)",
      total: value,
      coveredSeconds,
      windowSeconds,
    };
  }

  // sum
  if (complete) {
    const sum = total ?? 0;
    return {
      outcome: sum > spec.thresholdScaled ? "YES" : "NO",
      invalidKind: null,
      reason: sum > spec.thresholdScaled ? "suma > umbral" : "suma ≤ umbral (la igualdad es NO)",
      total: sum,
      coveredSeconds,
      windowSeconds,
    };
  }
  // Faltantes: una suma parcial de magnitudes no negativas que ya supera el umbral prueba SÍ (ADR-023).
  if (spec.missingPolicy === "partial_yes_else_invalidate" && total !== null && total > spec.thresholdScaled) {
    return {
      outcome: "YES",
      invalidKind: null,
      reason: "suma parcial ya supera el umbral: los faltantes no pueden bajarla",
      total,
      coveredSeconds,
      windowSeconds,
    };
  }
  return invalid(
    "missing",
    "faltan intervalos y la suma parcial no prueba SÍ: no se resuelve como NO",
    total,
    coveredSeconds,
    windowSeconds,
  );
}

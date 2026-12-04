/**
 * Lógica pura del formulario de tesis (01-product/06-question-screen): del texto
 * que escribe la persona al `ThesisPayload` que se sella. Los porcentajes se
 * convierten a bps por validación estricta, nunca con un parse ambiguo.
 */
import { parseThesis, THESIS_LIMITS, ThesisValidationError, type ThesisPayload } from "@/domain/forecasts/thesis";

/** «65», «65,5» o «65.5» → bps entero (6500, 6550); `null` si no es un porcentaje válido de 0 a 100 con un decimal. */
export function percentToBps(text: string): number | null {
  const m = /^(\d{1,3})(?:[.,](\d))?$/.exec(text.trim());
  if (!m) return null;
  const tenths = Number(m[1]) * 10 + Number(m[2] ?? 0);
  return tenths >= 0 && tenths <= 1000 ? tenths * 10 : null;
}

export function bpsToPercent(bps: number): string {
  return (bps / 100).toFixed(1).replace(/\.0$/, "").replace(".", ",");
}

export type FormValues = {
  probability: string;
  anchor: string;
  factors: { label: string; direction: "up" | "down" }[];
  evidence: string[];
  changeMyMind: string;
  note: string;
};

export type Completeness = { done: number; total: number; missing: string[] };

/** Contador de completitud: probabilidad, al menos un factor y la señal de cambio de opinión. */
export function completeness(values: FormValues): Completeness {
  const checks: [string, boolean][] = [
    ["probabilidad", percentToBps(values.probability) !== null],
    ["un factor", values.factors.some((f) => f.label.trim() !== "")],
    ["qué te haría cambiar de opinión", values.changeMyMind.trim() !== ""],
  ];
  return { done: checks.filter(([, ok]) => ok).length, total: checks.length, missing: checks.filter(([, ok]) => !ok).map(([n]) => n) };
}

/** Las tres fases del formulario: estimar, razonar, revisar y firmar. */
export const FORM_STEPS = [
  { id: "estimacion", short: "Probabilidad", title: "¿Qué probabilidad le das?", hint: "Estima la posibilidad de que la respuesta sea SÍ." },
  { id: "razones", short: "Razones", title: "Explica tu pronóstico", hint: "Menciona una razón y qué dato te haría cambiarlo." },
  { id: "firma", short: "Revisar", title: "Revisa y firma", hint: "Tu pronóstico se mantiene oculto hasta el cierre." },
] as const;

/** Lo que falta para poder pasar de una fase a la siguiente (vacío = se puede avanzar). La última fase no pide nada propio. */
export function stepMissing(step: number, values: FormValues): string[] {
  if (step === 0) return percentToBps(values.probability) === null ? ["una probabilidad de 0 a 100"] : [];
  if (step === 1) {
    const missing: string[] = [];
    if (!values.factors.some((f) => f.label.trim() !== "")) missing.push("un factor");
    if (values.changeMyMind.trim() === "") missing.push("qué te haría cambiar de opinión");
    return missing;
  }
  return [];
}

/** La fase `step` es accesible si todas las anteriores están completas. */
export function stepReachable(step: number, values: FormValues): boolean {
  for (let i = 0; i < step; i++) if (stepMissing(i, values).length > 0) return false;
  return true;
}

export type BuildContext = {
  questionId: string;
  forecaster: string;
  seq: number;
  /** Corte de información (Unix s), siempre en el pasado respecto del servidor. */
  informationCutoff: number;
  salt: string;
};

/** Construye y valida la tesis; devuelve los errores en español, uno por campo. */
export function buildThesis(values: FormValues, ctx: BuildContext): { ok: true; thesis: ThesisPayload } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const probabilityBps = percentToBps(values.probability);
  if (probabilityBps === null) errors.push("La probabilidad debe ser un porcentaje de 0 a 100 con un decimal como máximo.");
  const anchorBps = values.anchor.trim() === "" ? null : percentToBps(values.anchor);
  if (values.anchor.trim() !== "" && anchorBps === null) errors.push("El ancla debe ser un porcentaje de 0 a 100 o quedar vacía.");
  const factors = values.factors.filter((f) => f.label.trim() !== "").map((f) => ({ label: f.label.trim(), direction: f.direction }));
  if (factors.length > THESIS_LIMITS.factors) errors.push(`Máximo ${THESIS_LIMITS.factors} factores.`);
  const evidence = values.evidence
    .map((u) => u.trim())
    .filter((u) => u !== "")
    .map((ref) => ({ kind: "url" as const, ref }));
  if (errors.length > 0) return { ok: false, errors };

  try {
    const thesis = parseThesis({
      schema: "praev.thesis.v1",
      questionId: ctx.questionId,
      forecaster: ctx.forecaster,
      seq: ctx.seq,
      kind: "human",
      probabilityBps,
      anchorBps,
      factors,
      evidence,
      changeMyMind: values.changeMyMind.trim(),
      note: values.note.trim(),
      informationCutoff: ctx.informationCutoff,
      agent: null,
      salt: ctx.salt,
    });
    return { ok: true, thesis };
  } catch (error) {
    if (error instanceof ThesisValidationError) {
      return { ok: false, errors: error.issues.map((i) => `${i.path.join(".") || "tesis"}: ${i.message}`) };
    }
    throw error;
  }
}

/** Siguiente versión de un maker según los compromisos que la API ya muestra. */
export function nextSeq(items: readonly { address: string; seq: number }[], address: string): number {
  return items.filter((i) => i.address === address).reduce((max, i) => Math.max(max, i.seq), 0) + 1;
}

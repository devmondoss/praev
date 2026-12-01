/**
 * Umbral de acción p* = C/L (04-domain/07-exposure, HU-11). Todo en enteros (centavos) y con
 * BigInt para los productos cruzados: nunca coma flotante. Supuesto del modelo: actuar cuesta C
 * siempre y evita L completo si el evento ocurre. No es una instrucción: es «revisar alternativa».
 */
export const MAX_CENTS = 1_000_000_000_000n; // 1e12 centavos

export type CentsResult = { ok: true; cents: bigint } | { ok: false; reason: string };

/** «11000», «11 000,50» o «11000.5» → centavos enteros; rechaza negativos, exceso y más de 2 decimales. */
export function parseCents(text: string): CentsResult {
  const clean = text.trim().replace(/\s/g, "");
  const m = /^(\d{1,13})(?:[.,](\d{1,2}))?$/.exec(clean);
  if (!m) return { ok: false, reason: "Escribe un monto positivo con hasta 2 decimales." };
  const cents = BigInt(m[1]!) * 100n + BigInt((m[2] ?? "").padEnd(2, "0") || "0");
  if (cents > MAX_CENTS) return { ok: false, reason: "El monto excede el máximo permitido." };
  return { ok: true, cents };
}

export type Verdict =
  | { kind: "na"; reason: string }
  /** `thresholdBps` puede superar 10000 (C > L): ninguna probabilidad lo alcanza. */
  | { kind: "wait" | "review" | "indifferent"; thresholdBps: number; thresholdPercent: string; expectedLossCents: bigint };

/** Texto exacto de p* con dos decimales a partir de C y L (sin pasar por floats). */
export function thresholdPercent(costCents: bigint, lossCents: bigint): string {
  const hundredths = (costCents * 1_000_000n) / lossCents; // centésimas de punto porcentual, truncadas
  const whole = hundredths / 10_000n;
  const frac = (hundredths % 10_000n).toString().padStart(4, "0").slice(0, 2);
  return `${whole},${frac}`;
}

/**
 * Compara `p·L` con `C·10000` exactamente. `review`: p > p* (se alcanzó el umbral que definiste);
 * `wait`: p < p*; `indifferent`: igualdad. L = 0 → no hay umbral ni recomendación.
 */
export function evaluate(probabilityBps: number | null, costCents: bigint, lossCents: bigint): Verdict {
  if (probabilityBps === null || !Number.isInteger(probabilityBps) || probabilityBps < 0 || probabilityBps > 10_000) {
    return { kind: "na", reason: "Sin probabilidad para calcular." };
  }
  if (lossCents <= 0n) return { kind: "na", reason: "Con pérdida evitable 0 no hay umbral." };
  const p = BigInt(probabilityBps);
  const left = p * lossCents;
  const right = costCents * 10_000n;
  const kind = left > right ? "review" : left < right ? "wait" : "indifferent";
  return {
    kind,
    thresholdBps: Number((costCents * 10_000n) / lossCents),
    thresholdPercent: thresholdPercent(costCents, lossCents),
    // Pérdida esperada de no actuar, redondeada al centavo más cercano: no es un ahorro probado.
    expectedLossCents: (p * lossCents + 5_000n) / 10_000n,
  };
}

/** Centavos como «11.000,00» para mostrar. */
export function formatCents(cents: bigint): string {
  const whole = (cents / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${whole},${(cents % 100n).toString().padStart(2, "0")}`;
}

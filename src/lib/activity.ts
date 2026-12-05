/**
 * Actividad reciente de la portada (01-product/05-radar, ADR-051). Puro y compartido: junta los
 * pronósticos sellados y los pagos confirmados que ya están indexados, ordena y da texto.
 * No inventa eventos ni cifras: cada uno trae el hash de su transacción.
 */
export type ActivityEvent = {
  kind: "forecast" | "sponsor" | "tip";
  /** Quien firmó: el maker que selló o la persona que pagó. */
  address: string;
  txHash: string;
  /** Segundos Unix: hora del ledger (pronóstico) o de confirmación (pago). */
  at: number;
  questionId: string | null;
  title: string | null;
  mode: "LIVE" | "DEMO" | null;
  /** Solo pagos: «1 XLM», «1 USDC». */
  amountLabel: string | null;
};

/** Los más recientes primero; a igual hora, por hash para que el orden sea estable. Sin duplicar tx. */
export function mergeActivity(events: readonly ActivityEvent[], limit = 5): ActivityEvent[] {
  const seen = new Set<string>();
  return [...events]
    .sort((a, b) => b.at - a.at || a.txHash.localeCompare(b.txHash))
    .filter((event) => (seen.has(event.txHash) ? false : (seen.add(event.txHash), true)))
    .slice(0, Math.max(0, limit));
}

/** «hace 5 min», «hace 3 h», «hace 2 d». Un reloj por delante nunca da un tiempo negativo. */
export function ago(at: number, now: number): string {
  const seconds = Math.max(0, now - at);
  if (seconds < 60) return "hace un momento";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  return `hace ${Math.floor(hours / 24)} d`;
}

/** Qué pasó, sin adornos ni promesas: no habla de ganar ni de resultados. */
export function activityVerb(event: Pick<ActivityEvent, "kind" | "amountLabel">): string {
  switch (event.kind) {
    case "forecast":
      return "selló un pronóstico";
    case "sponsor":
      return `respaldó una pregunta con ${event.amountLabel ?? "un pago de prueba"}`;
    case "tip":
      return `agradeció un pronóstico con ${event.amountLabel ?? "un pago de prueba"}`;
  }
}

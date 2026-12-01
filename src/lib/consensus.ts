/**
 * Consenso de un conjunto de tesis reveladas (04-domain/06-consensus): mediana
 * de la última versión de cada maker. El ancla de control no entra. Puro.
 */
export function medianBps(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

export type ConsensusInput = { address: string; seq: number; kind: "human" | "agent"; probabilityBps: number };

/** Última versión por maker, y mediana de todas / solo de humanos. */
export function consensusOf(theses: readonly ConsensusInput[]): {
  all: { medianBps: number; n: number } | null;
  human: { medianBps: number; n: number } | null;
} {
  const latest = new Map<string, ConsensusInput>();
  for (const t of theses) {
    const current = latest.get(t.address);
    if (!current || t.seq > current.seq) latest.set(t.address, t);
  }
  const all = [...latest.values()];
  const summary = (xs: ConsensusInput[]) => {
    const median = medianBps(xs.map((x) => x.probabilityBps));
    return median === null ? null : { medianBps: median, n: xs.length };
  };
  return { all: summary(all), human: summary(all.filter((x) => x.kind === "human")) };
}

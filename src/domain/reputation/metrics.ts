/**
 * Métricas del perfil del maker (04-domain/10-reputation, ADR-029). Puras y
 * deterministas: todo se recalcula desde tesis reveladas y resoluciones, no
 * existe una reputación editable. Nunca se mezclan DEMO y LIVE.
 */
export type ScoredThesis = {
  questionId: string;
  address: string;
  kind: "human" | "agent";
  mode: "LIVE" | "DEMO";
  category: string;
  probabilityBps: number;
  /** Ancla fijada para la pregunta (tabla `baselines`), no la que el maker escribió. */
  baselineBps: number | null;
  /** Resultado binario de la pregunta. */
  outcome: 0 | 1;
};

/** Por debajo de este n el perfil es «Provisional» (umbral de interfaz, no garantía estadística). */
export const MIN_SAMPLE = 20;

const SCALE = 10_000;

/** `(p − 10000·y)²`, entre 0 y 1e8. */
export const lossUnits = (probabilityBps: number, outcome: 0 | 1): number => (probabilityBps - SCALE * outcome) ** 2;

/** Brier medio en [0, 1]; `null` sin datos. */
export function brier(items: readonly Pick<ScoredThesis, "probabilityBps" | "outcome">[]): number | null {
  if (items.length === 0) return null;
  return items.reduce((sum, t) => sum + lossUnits(t.probabilityBps, t.outcome), 0) / (items.length * SCALE * SCALE);
}

/** Skill frente al ancla sobre el mismo subconjunto: `1 − BS/BS_ancla`; `null` si no hay ancla o BS_ancla = 0. */
export function skillVsBaseline(items: readonly ScoredThesis[]): number | null {
  const withBaseline = items.filter((t): t is ScoredThesis & { baselineBps: number } => t.baselineBps !== null);
  if (withBaseline.length === 0) return null;
  const own = brier(withBaseline);
  const base = brier(withBaseline.map((t) => ({ probabilityBps: t.baselineBps, outcome: t.outcome })));
  if (own === null || base === null || base === 0) return null;
  return 1 - own / base;
}

/** Tasa de acierto: `p = 5000` se excluye del denominador y se cuenta aparte. */
export function hitRate(items: readonly Pick<ScoredThesis, "probabilityBps" | "outcome">[]): {
  hits: number;
  decided: number;
  undecided: number;
  rate: number | null;
} {
  let hits = 0;
  let decided = 0;
  let undecided = 0;
  for (const t of items) {
    if (t.probabilityBps === 5000) undecided += 1;
    else {
      decided += 1;
      if ((t.probabilityBps > 5000 && t.outcome === 1) || (t.probabilityBps < 5000 && t.outcome === 0)) hits += 1;
    }
  }
  return { hits, decided, undecided, rate: decided === 0 ? null : hits / decided };
}

export type PeerComparison = {
  /** Preguntas en las que hay a la vez tesis del maker y de los pares. */
  n: number;
  /** Brier del maker en esas preguntas. */
  own: number;
  /** Brier de los pares en las mismas preguntas. */
  peer: number;
  /** `peer − own`: positivo = el maker lo hizo mejor que sus pares. */
  edge: number;
};

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
};

/**
 * Compara a un maker con sus pares sobre las MISMAS preguntas y el mismo modo: la mediana de
 * los demás humanos («consenso») o la tesis del agente de IA. `null` si no hay preguntas en común:
 * sin pares no se inventa una comparación. Un maker no se compara consigo mismo.
 */
export function versusPeers(
  all: readonly ScoredThesis[],
  address: string,
  mode: "LIVE" | "DEMO",
  peers: "human" | "agent",
): PeerComparison | null {
  const own = all.filter((t) => t.address === address && t.mode === mode);
  if (own.length === 0) return null;
  const mine: { probabilityBps: number; outcome: 0 | 1 }[] = [];
  const theirs: { probabilityBps: number; outcome: 0 | 1 }[] = [];
  for (const t of own) {
    const others = all.filter((o) => o.questionId === t.questionId && o.mode === mode && o.address !== address && o.kind === peers);
    if (others.length === 0) continue;
    mine.push({ probabilityBps: t.probabilityBps, outcome: t.outcome });
    theirs.push({ probabilityBps: median(others.map((o) => o.probabilityBps)), outcome: t.outcome });
  }
  if (mine.length === 0) return null;
  const ownBrier = brier(mine)!;
  const peerBrier = brier(theirs)!;
  return { n: mine.length, own: ownBrier, peer: peerBrier, edge: peerBrier - ownBrier };
}

export type CalibrationBin = {
  /** Límites del tramo de probabilidad, en bps (el último incluye 10000). */
  fromBps: number;
  toBps: number;
  n: number;
  /** Probabilidad media dicha y frecuencia real de SÍ en el tramo, en bps. */
  meanBps: number;
  observedBps: number;
};

/** Cinco tramos de 20 puntos. Solo tramos con datos y solo con n ≥ `MIN_SAMPLE`: antes sería ruido. */
export function calibration(items: readonly ScoredThesis[]): CalibrationBin[] | null {
  if (new Set(items.map((t) => t.questionId)).size < MIN_SAMPLE) return null;
  const bins: CalibrationBin[] = [];
  for (let from = 0; from < SCALE; from += 2000) {
    const to = from + 2000;
    const inBin = items.filter((t) => t.probabilityBps >= from && (to === SCALE ? t.probabilityBps <= to : t.probabilityBps < to));
    if (inBin.length === 0) continue;
    bins.push({
      fromBps: from,
      toBps: to,
      n: inBin.length,
      meanBps: Math.round(inBin.reduce((a, t) => a + t.probabilityBps, 0) / inBin.length),
      observedBps: Math.round((inBin.reduce((a, t) => a + t.outcome, 0) / inBin.length) * SCALE),
    });
  }
  return bins;
}

export type MakerStats = {
  address: string;
  kind: "human" | "agent";
  mode: "LIVE" | "DEMO";
  /** Preguntas únicas puntuadas. */
  n: number;
  brier: number | null;
  skill: number | null;
  hit: ReturnType<typeof hitRate>;
  provisional: boolean;
};

/** Estadísticas por maker y modo; una cohorte nunca mezcla LIVE con DEMO. */
export function statsByMaker(items: readonly ScoredThesis[]): MakerStats[] {
  const groups = new Map<string, ScoredThesis[]>();
  for (const t of items) {
    const key = `${t.mode}:${t.address}`;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  return [...groups.values()]
    .map((g) => {
      const first = g[0]!;
      // n cuenta preguntas únicas: una pregunta con varias versiones aporta solo la última (la que llega aquí).
      const n = new Set(g.map((t) => t.questionId)).size;
      return {
        address: first.address,
        kind: first.kind,
        mode: first.mode,
        n,
        brier: brier(g),
        skill: skillVsBaseline(g),
        hit: hitRate(g),
        provisional: n < MIN_SAMPLE,
      };
    })
    .sort((a, b) => a.mode.localeCompare(b.mode) || a.address.localeCompare(b.address));
}

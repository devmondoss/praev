/**
 * Decision Register local y demostrativo (04-domain/08, HU-36): demuestra el vínculo
 * pronóstico → decisión, no un efecto causal. Los snapshots son inmutables, viven solo en
 * el navegador (`praev.demo.decisions.v1`, máximo 50, sin PII) y no se reescriben aunque el
 * consenso cambie. La hora es del cliente y NO es un sello verificable.
 */
export const DECISIONS_KEY = "praev.demo.decisions.v1";
export const MAX_SNAPSHOTS = 50;
export const DISCLAIMER =
  "Simulación local: no es una instrucción, no mide un ahorro real y la hora es la de tu navegador, no un sello verificable.";

export type DecisionAction = "review" | "act" | "wait";

export type DecisionSnapshot = {
  schemaVersion: 1;
  id: string;
  questionId: string;
  mode: "DEMO";
  capturedAtClient: number;
  /** Probabilidad (bps) con la que se decidió y de dónde salió. */
  probabilityBps: number;
  probabilitySource: "consensus" | "anchor";
  thresholdInputs: { mitigationCostCents: string; avoidableLossCents: string; currency: "USD" };
  action: DecisionAction;
  rationale: string;
  deadline: number;
  disclaimer: string;
};

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function isSnapshot(v: unknown): v is DecisionSnapshot {
  const s = v as DecisionSnapshot;
  return (
    typeof s === "object" && s !== null && s.schemaVersion === 1 && typeof s.id === "string" && typeof s.questionId === "string" &&
    s.mode === "DEMO" && Number.isSafeInteger(s.probabilityBps) && ["review", "act", "wait"].includes(s.action)
  );
}

export function createDecisionRegister(storage: StorageLike | null) {
  let memory: DecisionSnapshot[] = [];

  function read(): DecisionSnapshot[] {
    if (!storage) return memory;
    try {
      const raw = storage.getItem(DECISIONS_KEY);
      if (!raw) return memory;
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isSnapshot) : [];
    } catch {
      return memory;
    }
  }
  function write(list: DecisionSnapshot[]) {
    memory = list;
    try {
      storage?.setItem(DECISIONS_KEY, JSON.stringify(list));
    } catch {
      // Sin almacenamiento: queda en memoria durante la sesión.
    }
  }

  return {
    list: (questionId?: string): DecisionSnapshot[] => read().filter((s) => questionId === undefined || s.questionId === questionId),
    /** Añade un snapshot nuevo; nunca modifica uno existente. Si pasa de 50 descarta el más antiguo. */
    add(snapshot: DecisionSnapshot): void {
      write([...read(), Object.freeze({ ...snapshot })].slice(-MAX_SNAPSHOTS));
    },
    /** Borrado explícito de todo el historial local. */
    clear(): void {
      memory = [];
      try {
        storage?.removeItem(DECISIONS_KEY);
      } catch {
        // nada que borrar
      }
    },
    /** JSON descargable con el historial completo. */
    export: (): string => JSON.stringify({ export: "praev.decisions.v1", disclaimer: DISCLAIMER, snapshots: read() }, null, 2),
  };
}

export type OutcomeReview = {
  probabilityAtDecision: number;
  chosenAction: DecisionAction;
  outcome: "YES" | "NO" | "INVALID" | null;
  /** Brier de la probabilidad con la que se decidió; `null` si no hay resultado binario. */
  brier: number | null;
  note: string;
};

/** Revisión al resolverse la pregunta: pronóstico al decidir, acción, resultado y Brier. */
export function reviewDecision(snapshot: DecisionSnapshot, outcome: "YES" | "NO" | "INVALID" | null): OutcomeReview {
  const y = outcome === "YES" ? 1 : outcome === "NO" ? 0 : null;
  return {
    probabilityAtDecision: snapshot.probabilityBps,
    chosenAction: snapshot.action,
    outcome,
    brier: y === null ? null : (snapshot.probabilityBps - 10_000 * y) ** 2 / 100_000_000,
    note: "Resultado operativo no medido. Una decisión puede ser razonable y tener un resultado adverso.",
  };
}

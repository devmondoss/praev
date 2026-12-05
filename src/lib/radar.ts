/**
 * Modelo del Radar (01-product/05-radar, HU-27). Puro y compartido: no lee la
 * base ni la red. Nunca inventa una probabilidad: antes del cierre solo se
 * muestra cuántas tesis hay selladas; el consenso llega con el revelado.
 */
import { CATEGORIES, isKnownSubcategory, type CategoryId } from "@/domain/questions/categories";
import { subcategoryShort } from "@/lib/category-style";
import type { QuestionSpec } from "@/domain/questions/spec";

export type RadarMode = "all" | "LIVE" | "DEMO";
export type RadarState = "open" | "closed" | "resolved" | "all";
export type RadarFilters = {
  mode: RadarMode;
  state: RadarState;
  category: CategoryId | "all";
  subcategory?: string;
  query?: string;
};

export type Phase = "open" | "awaiting_resolution" | "resolved" | "invalid" | "cancelled";

export type RadarQuestion = {
  id: string;
  spec: QuestionSpec;
  status: "OPEN" | "RESOLVED" | "INVALID" | "CANCELLED";
  createdTx: string | null;
  /** Makers con al menos un pronóstico sellado; `null` si el indexador aún no corrió. */
  sealedMakers: number | null;
  /** Resultado oficial de una pregunta terminal; ausente o `null` si aún no hay. */
  outcome?: "YES" | "NO" | "INVALID" | null;
};

const MODES: readonly RadarMode[] = ["all", "LIVE", "DEMO"];
const STATES: readonly RadarState[] = ["open", "closed", "resolved", "all"];

type Params = Record<string, string | string[] | undefined>;

function one(params: Params, key: string): string | undefined {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

/** Valores desconocidos caen al defecto: la URL nunca rompe la página. */
export function parseRadarFilters(params: Params): RadarFilters {
  const mode = one(params, "modo");
  const state = one(params, "estado");
  const rawCategory = one(params, "categoria");
  const category = rawCategory !== undefined && Object.hasOwn(CATEGORIES, rawCategory) ? (rawCategory as CategoryId) : "all";
  const rawSubcategory = one(params, "subcategoria");
  const query = one(params, "q")?.trim().slice(0, 120);
  const filters: RadarFilters = {
    mode: MODES.includes(mode as RadarMode) ? (mode as RadarMode) : "all",
    state: STATES.includes(state as RadarState) ? (state as RadarState) : "open",
    category,
  };
  if (category !== "all" && rawSubcategory && isKnownSubcategory(category, rawSubcategory)) {
    filters.subcategory = rawSubcategory;
  }
  if (query) filters.query = query;
  return filters;
}

function normalizeSearchText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
}

function questionSearchText(q: RadarQuestion): string {
  return normalizeSearchText(
    [
      q.spec.title,
      categoryLabel(q.spec.category),
      q.spec.category,
      subcategoryShort(q.spec.subcategory) ?? q.spec.subcategory,
      q.spec.subcategory,
      q.spec.country,
      countryName(q.spec.country),
      q.spec.region ?? "",
      q.spec.decisionContext,
      q.spec.humanImpact,
      q.spec.economicImpact,
      ...q.spec.beneficiaries,
      q.spec.source.name,
      q.spec.source.dataset,
      q.spec.source.stationOrSeries,
    ].join(" "),
  );
}

export function phaseOf(q: Pick<RadarQuestion, "status" | "spec">, now: number): Phase {
  if (q.status === "RESOLVED") return "resolved";
  if (q.status === "INVALID") return "invalid";
  if (q.status === "CANCELLED") return "cancelled";
  return now < q.spec.closesAt ? "open" : "awaiting_resolution";
}

function matchesState(phase: Phase, state: RadarState): boolean {
  if (state === "all") return true;
  if (state === "open") return phase === "open";
  if (state === "closed") return phase === "awaiting_resolution";
  return phase === "resolved" || phase === "invalid" || phase === "cancelled";
}

/**
 * Filtra y ordena: LIVE antes que DEMO (la DEMO nunca encabeza), luego por
 * cierre más próximo, alta relevancia primero y el id como desempate estable.
 */
export function selectRadar(questions: RadarQuestion[], filters: RadarFilters, now: number): RadarQuestion[] {
  const query = normalizeSearchText(filters.query ?? "");
  return questions
    .filter((q) => filters.mode === "all" || q.spec.mode === filters.mode)
    .filter((q) => filters.category === "all" || q.spec.category === filters.category)
    .filter((q) => !filters.subcategory || q.spec.subcategory === filters.subcategory)
    .filter((q) => matchesState(phaseOf(q, now), filters.state))
    .filter((q) => !query || questionSearchText(q).includes(query))
    .sort(
      (a, b) =>
        Number(a.spec.mode === "DEMO") - Number(b.spec.mode === "DEMO") ||
        a.spec.closesAt - b.spec.closesAt ||
        Number(b.spec.relevance === "high") - Number(a.spec.relevance === "high") ||
        a.id.localeCompare(b.id),
    );
}

const PET = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Cierre en hora de Lima, p. ej. «30 nov 2026, 18:00 PET». */
export function formatPet(unixSeconds: number): string {
  return `${PET.format(new Date(unixSeconds * 1000)).replace(/\./g, "")} PET`;
}

/** Texto del bloque de señal: nunca un número de consenso antes del revelado. */
export function signalLabel(q: RadarQuestion, phase: Phase): string {
  if (phase === "cancelled") return "Cancelada antes del cierre";
  if (q.sealedMakers === null) return "Conteo de pronósticos pendiente del indexador";
  if (q.sealedMakers === 0) return phase === "open" ? "Sé el primero en pronosticar" : "Cerró sin pronósticos sellados";
  const n = q.sealedMakers === 1 ? "1 pronóstico sellado" : `${q.sealedMakers} pronósticos sellados`;
  return phase === "open" ? `${n} · el consenso se revela al cierre` : `${n} · consenso pendiente de revelado`;
}

const OUTCOME_BRIEF = { YES: "Resultado: SÍ", NO: "Resultado: NO", INVALID: "Invalidada" } as const;

/** Versión corta para la tarjeta móvil; el texto largo vive en `signalLabel`. */
export function signalBrief(q: RadarQuestion, phase: Phase): string {
  if (phase === "cancelled") return "Cancelada";
  // Una pregunta resuelta enseña lo que importa: qué decidió la fuente oficial.
  if (q.outcome && (phase === "resolved" || phase === "invalid")) return OUTCOME_BRIEF[q.outcome];
  if (q.sealedMakers === null) return "Conteo pendiente";
  if (q.sealedMakers === 0) return phase === "open" ? "Nadie ha pronosticado aún" : "Sin pronósticos";
  return q.sealedMakers === 1 ? "1 pronóstico sellado" : `${q.sealedMakers} pronósticos sellados`;
}

/** Antelación mínima para que una pregunta sea «destacada»: tiempo real para pronosticar. */
const FEATURED_MIN_HORIZON = 24 * 3600;

/** Temas que se entienden sin ser especialista, en el orden en que abren la portada (ADR-048). */
const EVERYDAY_TOPICS: readonly string[] = ["fx_daily", "precipitation", "enso"];

/**
 * Hasta `limit` preguntas LIVE abiertas con al menos un día por delante. Primero una por cada tema
 * cotidiano (dólar, lluvia, El Niño); dentro del tema, la de alta relevancia que cierra antes. Si
 * faltan temas, completa con preguntas de alta relevancia, una por subcategoría mientras haya
 * variedad. La relevancia y el tema vienen de la propia especificación; nada se inventa.
 */
export function featuredQuestions(questions: RadarQuestion[], now: number, limit = 3): RadarQuestion[] {
  const high = (q: RadarQuestion) => q.spec.relevance === "high";
  const open = questions
    .filter((q) => q.spec.mode === "LIVE" && phaseOf(q, now) === "open" && q.spec.closesAt - now >= FEATURED_MIN_HORIZON)
    .sort((a, b) => a.spec.closesAt - b.spec.closesAt || a.id.localeCompare(b.id));
  const picked: RadarQuestion[] = [];
  const topics = new Set<string>();
  const take = (q: RadarQuestion | undefined) => {
    if (!q || picked.length >= limit || picked.includes(q)) return;
    topics.add(q.spec.subcategory);
    picked.push(q);
  };
  for (const topic of EVERYDAY_TOPICS) {
    const same = open.filter((q) => q.spec.subcategory === topic);
    take(same.find(high) ?? same[0]);
  }
  const rest = open.filter(high);
  for (const q of rest) if (!topics.has(q.spec.subcategory)) take(q);
  for (const q of rest) take(q);
  return picked;
}

const SHORT = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Fecha corta en hora de Lima, p. ej. «lun 30 nov, 18:00 PET». */
export function formatPetShort(unixSeconds: number): string {
  return `${SHORT.format(new Date(unixSeconds * 1000)).replace(/\./g, "").replace(/^(\S+),/, "$1")} PET`;
}

/** Distancia legible al cierre: «5 h», «12 min», «2 d». Siempre positiva. */
export function distanceLabel(fromSeconds: number, toSeconds: number): string {
  const s = Math.abs(toSeconds - fromSeconds);
  if (s < 60) return "menos de 1 min";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h`;
  return `${Math.floor(s / 86_400)} d`;
}

/** Resumen real para la cabecera del Radar: abiertas ahora y cuándo cierra la próxima. */
export function radarSummary(
  questions: RadarQuestion[],
  now: number,
): { open: number; nextClosesAt: number | null } {
  const open = questions.filter((q) => phaseOf(q, now) === "open");
  return {
    open: open.length,
    nextClosesAt: open.length === 0 ? null : Math.min(...open.map((q) => q.spec.closesAt)),
  };
}

/** Preguntas por categoría, para los mosaicos de categoría. */
export function countByCategory(questions: RadarQuestion[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const q of questions) counts.set(q.spec.category, (counts.get(q.spec.category) ?? 0) + 1);
  return counts;
}

/** Preguntas por evento dentro de su categoría, para los filtros del Radar. */
export function countBySubcategory(questions: RadarQuestion[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const q of questions) {
    const key = `${q.spec.category}:${q.spec.subcategory}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export const PHASE_LABEL: Record<Phase, string> = {
  open: "Abierta",
  awaiting_resolution: "Por resolver",
  resolved: "Resuelta",
  invalid: "Invalidada",
  cancelled: "Cancelada",
};

const REGIONS = new Intl.DisplayNames(["es"], { type: "region" });

export function countryName(code: string): string {
  if (code === "XX") return "Sin país";
  try {
    return REGIONS.of(code) ?? code;
  } catch {
    return code;
  }
}

export function categoryLabel(id: string): string {
  return Object.hasOwn(CATEGORIES, id) ? CATEGORIES[id as CategoryId].label : id;
}

/** Enlace del Radar con los filtros dados; omite los valores por defecto. */
export function radarHref(filters: RadarFilters): string {
  const params = new URLSearchParams();
  if (filters.mode !== "all") params.set("modo", filters.mode);
  if (filters.state !== "open") params.set("estado", filters.state);
  if (filters.category !== "all") params.set("categoria", filters.category);
  if (filters.category !== "all" && filters.subcategory) params.set("subcategoria", filters.subcategory);
  const query = filters.query?.trim().slice(0, 120);
  if (query) params.set("q", query);
  const search = params.toString();
  return search ? `/?${search}` : "/";
}

/**
 * Preguntas que la guía de «Primeros pasos» enseña: una abierta para sellar la primera tesis
 * (una LIVE que cierre pronto; solo si no queda ninguna, una DEMO) y una ya resuelta para abrir
 * el verificador. `null` cuando no hay ninguna.
 */
export function guideTargets(
  questions: RadarQuestion[],
  now: number,
): { practice: { id: string } | null; verify: { id: string } | null } {
  const byClosing = (a: RadarQuestion, b: RadarQuestion) => a.spec.closesAt - b.spec.closesAt || a.id.localeCompare(b.id);
  const open = questions.filter((q) => phaseOf(q, now) === "open");
  const practice =
    [...open.filter((q) => q.spec.mode === "LIVE")].sort(byClosing)[0] ?? [...open].sort(byClosing)[0] ?? null;
  // Una resuelta real vale más que una de práctica, y la más reciente primero.
  const verify =
    questions
      .filter((q) => q.status === "RESOLVED")
      .sort(
        (a, b) =>
          Number(a.spec.mode === "DEMO") - Number(b.spec.mode === "DEMO") ||
          b.spec.closesAt - a.spec.closesAt ||
          a.id.localeCompare(b.id),
      )[0] ?? null;
  return { practice: practice && { id: practice.id }, verify: verify && { id: verify.id } };
}

/**
 * Título para mostrar: quita los segundos cuando son «:00» («2 dic, 00:00:00 PET» → «2 dic, 00:00 PET»).
 * Solo es presentación: el texto sellado en la cadena y en la especificación no cambia.
 */
export function displayTitle(title: string): string {
  return title.replace(/(\d{1,2}:\d{2}):00(?= PET)/g, "$1");
}

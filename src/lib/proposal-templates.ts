/**
 * Proponer eligiendo en vez de escribiendo (ADR-049): tema, plazo y para qué sirve arman una
 * pregunta completa que se puede ajustar. Puro y probado. No trae cifras de mercado: las preguntas
 * comparan contra el último dato publicado o contra un nivel que la persona elige.
 */
import type { ProposalValues } from "./proposal-form";

type Use = { id: string; label: string; beneficiary: string; decision: string };
type Level = { id: string; label: string; value: string };

export type ProposalTemplate = {
  id: string;
  label: string;
  category: Exclude<ProposalValues["category"], "">;
  subcategory: string;
  region: string;
  source: string;
  levels?: readonly Level[];
  uses: readonly Use[];
  question: (date: string, today: string, level: string) => string;
};

export const PROPOSAL_TEMPLATES: readonly ProposalTemplate[] = [
  {
    id: "dolar",
    label: "El dólar",
    category: "economy_finance",
    subcategory: "fx_daily",
    region: "",
    source: "BCRP, tipo de cambio interbancario venta",
    question: (date, today) => `¿El tipo de cambio del BCRP del ${date} será mayor que el último publicado al ${today}?`,
    uses: [
      { id: "pago", label: "Tengo que pagar en dólares", beneficiary: "Quienes pagan en dólares", decision: "Decidir si compro los dólares ahora o espero." },
      { id: "cobro", label: "Voy a cobrar en dólares", beneficiary: "Quienes cobran en dólares", decision: "Decidir si cambio mis dólares a soles ahora o espero." },
      { id: "ahorro", label: "Tengo ahorros o deudas", beneficiary: "Hogares con ahorros o deudas en dólares", decision: "Decidir en qué moneda guardo mis ahorros." },
    ],
  },
  {
    id: "lluvia",
    label: "La lluvia en Piura",
    category: "climate_environment",
    subcategory: "precipitation",
    region: "Piura",
    source: "SENAMHI, estación Chulucanas (Piura)",
    levels: [
      { id: "algo", label: "Algo de lluvia (1 mm)", value: "1" },
      { id: "moderada", label: "Moderada (10 mm)", value: "10" },
      { id: "fuerte", label: "Fuerte (40 mm)", value: "40" },
    ],
    question: (date, _today, level) => `¿En Chulucanas (Piura) lloverá más de ${level} mm el ${date}?`,
    uses: [
      { id: "agro", label: "Voy a sembrar o regar", beneficiary: "Agricultores de la zona", decision: "Decidir si siembro o riego antes de esa fecha." },
      { id: "obras", label: "Preparo drenajes u obras", beneficiary: "Municipios y obras locales", decision: "Decidir si limpio drenajes o reprogramo trabajos." },
      { id: "carga", label: "Muevo carga por la zona", beneficiary: "Transportistas de la zona", decision: "Decidir si muevo la carga antes o después." },
    ],
  },
  {
    id: "inflacion",
    label: "Los precios",
    category: "economy_finance",
    subcategory: "inflation_monthly",
    region: "Lima",
    source: "INEI y BCRP, índice de precios de Lima Metropolitana",
    question: (date) => `¿La inflación mensual de Lima que se publique antes del ${date} será mayor que la del mes anterior?`,
    uses: [
      { id: "negocio", label: "Tengo un negocio", beneficiary: "Pequeños negocios", decision: "Decidir si ajusto mis precios de venta." },
      { id: "familia", label: "Compro para mi casa", beneficiary: "Familias que compran para el mes", decision: "Decidir si adelanto compras grandes." },
    ],
  },
  {
    id: "tasa",
    label: "La tasa de interés",
    category: "economy_finance",
    subcategory: "policy_rate",
    region: "",
    source: "BCRP, tasa de referencia",
    question: (date, today) => `¿La tasa de referencia del BCRP vigente el ${date} será mayor que la vigente el ${today}?`,
    uses: [
      { id: "prestamo", label: "Voy a pedir un préstamo", beneficiary: "Quienes van a pedir un préstamo", decision: "Decidir si tomo el préstamo ahora o espero." },
      { id: "plazo", label: "Tengo ahorros", beneficiary: "Personas con ahorros", decision: "Decidir si dejo mi dinero a plazo fijo ahora o después." },
    ],
  },
  {
    id: "nino",
    label: "El Niño",
    category: "natural_hazards",
    subcategory: "enso",
    region: "Costa",
    source: "ENFEN, comunicado oficial",
    question: (date) => `¿El comunicado oficial del ENFEN vigente el ${date} indicará Alerta de El Niño Costero?`,
    uses: [
      { id: "agro", label: "Siembro en la costa", beneficiary: "Agricultores de la costa", decision: "Decidir qué y cuándo siembro." },
      { id: "pesca", label: "Vivo de la pesca", beneficiary: "Pescadores y plantas", decision: "Decidir cómo preparo la temporada." },
      { id: "prevencion", label: "Preparo prevención", beneficiary: "Municipios de la costa", decision: "Decidir si adelanto obras de prevención." },
    ],
  },
];

export const WHEN_OPTIONS = [
  { id: "semana", label: "En 1 semana", days: 7 },
  { id: "quincena", label: "En 2 semanas", days: 14 },
  { id: "mes", label: "En 1 mes", days: 30 },
] as const;

/** A partir de qué probabilidad la persona revisaría su decisión. */
export const REVIEW_OPTIONS = [
  { id: "30", label: "Desde 30 %" },
  { id: "50", label: "Desde 50 %" },
  { id: "80", label: "Desde 80 %" },
] as const;

export type TemplateChoice = { when: string; use: string; level: string; review: string };

export const defaultChoice = (template: ProposalTemplate): TemplateChoice => ({
  when: WHEN_OPTIONS[0].id,
  use: template.uses[0]!.id,
  level: template.levels?.[0]?.id ?? "",
  review: "50",
});

const DAY = 86_400;
const LABEL = new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", day: "numeric", month: "short", year: "numeric" });
const ISO = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" });
const label = (t: number) => LABEL.format(new Date(t * 1000)).replace(/\./g, "");

export function templateValues(template: ProposalTemplate, choice: TemplateChoice, now: number): ProposalValues {
  const days = (WHEN_OPTIONS.find((o) => o.id === choice.when) ?? WHEN_OPTIONS[0]).days;
  const use = template.uses.find((u) => u.id === choice.use) ?? template.uses[0]!;
  const level = template.levels?.find((l) => l.id === choice.level)?.value ?? template.levels?.[0]?.value ?? "";
  const event = now + days * DAY;
  return {
    category: template.category,
    subcategory: template.subcategory,
    country: "PE",
    region: template.region,
    question: template.question(label(event), label(now), level),
    decisionContext: use.decision,
    beneficiary: use.beneficiary,
    sourceSuggestion: template.source,
    referencePercent: choice.review,
    decideBy: ISO.format(new Date((event - DAY) * 1000)),
  };
}

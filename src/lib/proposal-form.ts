/**
 * Del formulario de «Proponer» a una `praev.proposal.v1` válida. Puro y probado: los errores
 * salen en español, uno por campo, y nunca se envía algo que el servidor vaya a rechazar.
 */
import { CATEGORIES, enabledAggregation, isCategoryEnabled, type CategoryId } from "@/domain/questions/categories";
import { type Proposal, ProposalError, parseProposal } from "@/domain/questions/proposal";
import { percentToBps } from "@/lib/thesis-form";

export type ProposalValues = {
  category: CategoryId | "";
  subcategory: string;
  country: string;
  region: string;
  question: string;
  decisionContext: string;
  beneficiary: string;
  sourceSuggestion: string;
  referencePercent: string;
  /** `YYYY-MM-DD` en hora de Lima, opcional. */
  decideBy: string;
};

/** Subcategorías con fuente habilitada, para ofrecerlas en el formulario. */
export function enabledSubcategories(category: CategoryId): { id: string; label: string }[] {
  const labels: Record<string, string> = {
    fx_daily: "Tipo de cambio diario",
    inflation_monthly: "Inflación mensual",
    precipitation: "Lluvia acumulada",
  };
  return Object.keys(CATEGORIES[category].subcategories)
    .filter((sub) => enabledAggregation(category, sub) !== null)
    .map((id) => ({ id, label: labels[id] ?? id }));
}

export const enabledCategoryIds = (): CategoryId[] => (Object.keys(CATEGORIES) as CategoryId[]).filter(isCategoryEnabled);

export function buildProposal(values: ProposalValues, requester: string, now: number): { ok: true; proposal: Proposal } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const referenceBps = values.referencePercent.trim() === "" ? null : percentToBps(values.referencePercent);
  if (values.referencePercent.trim() !== "" && referenceBps === null) errors.push("El umbral de referencia debe ser un porcentaje de 0 a 100 (sin montos).");
  let decideBy: number | null = null;
  if (values.decideBy.trim() !== "") {
    const t = Date.parse(`${values.decideBy}T23:59:59-05:00`) / 1000;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.decideBy) || !Number.isFinite(t)) errors.push("La fecha límite no es válida.");
    else if (t <= now) errors.push("La fecha límite debe ser futura.");
    else decideBy = Math.floor(t);
  }
  if (values.category === "") errors.push("Elige una categoría.");
  if (errors.length > 0) return { ok: false, errors };
  try {
    return {
      ok: true,
      proposal: parseProposal({
        schema: "praev.proposal.v1",
        requester,
        category: values.category,
        subcategory: values.subcategory,
        country: values.country.trim().toUpperCase(),
        region: values.region.trim() === "" ? null : values.region.trim(),
        question: values.question.trim(),
        decisionContext: values.decisionContext.trim(),
        beneficiaries: [values.beneficiary.trim()],
        sourceSuggestion: values.sourceSuggestion.trim(),
        referenceThresholdBps: referenceBps,
        decideBy,
        createdAt: now,
      }),
    };
  } catch (error) {
    if (error instanceof ProposalError) return { ok: false, errors: error.issues };
    throw error;
  }
}

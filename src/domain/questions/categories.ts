/**
 * Catálogo de categorías (docs/04-domain/12-categories.md, ADR-028, ADR-044).
 *
 * Es un dato, no un esquema: habilitar una subcategoría no exige migrar la
 * base. Una macro está habilitada si al menos una de sus subcategorías lo está.
 * `null` sigue siendo mapa, sin admisión. La admisión deja crear la pregunta;
 * la resolución automática es otra cosa (BCRP y SENAMHI) y el resto lo cierra
 * el operador.
 */

export type Aggregation = "sum" | "single";

type Subcategory = {
  /** null = mapa, sin admisión. Una lista admite cada agregación que trae el catálogo. */
  aggregation: Aggregation | readonly Aggregation[] | null;
};

export const CATEGORIES = {
  economy_finance: {
    label: "Economía y finanzas",
    subcategories: {
      fx_daily: { aggregation: "single" },
      inflation_monthly: { aggregation: "single" },
      policy_rate: { aggregation: "single" },
      sovereign_spread: { aggregation: "single" },
      reserves: { aggregation: "single" },
      markets: { aggregation: "single" },
      activity: { aggregation: "single" },
      public_spending: { aggregation: "single" },
      crypto_price: { aggregation: "single" },
      credit: { aggregation: "single" },
      credit_quality: { aggregation: "single" },
      lending_rates: { aggregation: "single" },
      tax_revenue: { aggregation: "single" },
      public_procurement: { aggregation: "single" },
      construction: { aggregation: "single" },
      consumption: { aggregation: "single" },
      business_confidence: { aggregation: "single" },
      real_exchange_rate: { aggregation: "single" },
    },
  },
  commodities_energy: {
    label: "Materias primas y energía",
    subcategories: {
      metals: { aggregation: "single" },
      oil_gas: { aggregation: "single" },
      power_demand: { aggregation: "single" },
      power_tariffs: { aggregation: "single" },
    },
  },
  climate_environment: {
    label: "Clima y ambiente",
    subcategories: {
      precipitation: { aggregation: "sum" },
      temperature: { aggregation: null },
      hydrology: { aggregation: null },
      air_quality: { aggregation: null },
    },
  },
  agri_food: {
    label: "Agro y alimentos",
    subcategories: {
      wholesale_prices: { aggregation: "single" },
      coffee: { aggregation: "single" },
      harvest: { aggregation: null },
      supply: { aggregation: null },
    },
  },
  fisheries: {
    label: "Pesca",
    subcategories: {
      season: { aggregation: "single" },
      fishmeal: { aggregation: "single" },
      stock_assessment: { aggregation: "single" },
      landings: { aggregation: null },
    },
  },
  logistics_trade: {
    label: "Logística y comercio exterior",
    subcategories: {
      port_status: { aggregation: null },
      exports: { aggregation: "single" },
      freight: { aggregation: "single" },
      tourism: { aggregation: "single" },
      air_traffic: { aggregation: "sum" },
    },
  },
  natural_hazards: {
    label: "Riesgos naturales",
    subcategories: {
      earthquakes: { aggregation: "sum" },
      enso: { aggregation: "single" },
      volcanic: { aggregation: null },
    },
  },
  health: {
    label: "Salud",
    subcategories: { epidemiology: { aggregation: "single" }, alerts: { aggregation: null } },
  },
  regulation: {
    label: "Regulación",
    subcategories: { rules: { aggregation: "single" }, rates_fees: { aggregation: "single" } },
  },
  society: {
    label: "Sociedad y conflictividad",
    subcategories: { social_conflicts: { aggregation: "single" }, employment: { aggregation: "single" } },
  },
  tech_networks: {
    label: "Tecnología y redes",
    subcategories: {
      stellar_network: { aggregation: ["single", "sum"] },
      connectivity: { aggregation: null },
    },
  },
} as const satisfies Record<string, { label: string; subcategories: Record<string, Subcategory> }>;

export type CategoryId = keyof typeof CATEGORIES;

export const CATEGORY_IDS = Object.keys(CATEGORIES) as CategoryId[];

function subcategoriesOf(category: string): Record<string, Subcategory> | undefined {
  return Object.hasOwn(CATEGORIES, category)
    ? (CATEGORIES[category as CategoryId].subcategories as Record<string, Subcategory>)
    : undefined;
}

/** Agregaciones admitidas, o null si la subcategoría no está habilitada. */
export function enabledAggregations(category: string, subcategory: string): readonly Aggregation[] | null {
  const subs = subcategoriesOf(category);
  if (!subs || !Object.hasOwn(subs, subcategory)) return null;
  const aggregation = subs[subcategory]!.aggregation;
  if (aggregation === null) return null;
  return typeof aggregation === "string" ? [aggregation] : aggregation;
}

/** Agregación única si solo hay una; null si está apagada o admite más de una. */
export function enabledAggregation(category: string, subcategory: string): Aggregation | null {
  const list = enabledAggregations(category, subcategory);
  return list?.length === 1 ? list[0]! : null;
}

export function isCategoryEnabled(category: string): boolean {
  const subs = subcategoriesOf(category);
  return !!subs && Object.values(subs).some((s) => s.aggregation !== null);
}

export function isKnownSubcategory(category: string, subcategory: string): boolean {
  const subs = subcategoriesOf(category);
  return !!subs && Object.hasOwn(subs, subcategory);
}

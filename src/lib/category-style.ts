/**
 * Etiqueta visual de cada categoría: icono, nombre corto y tono de color.
 * Sirve para distinguir de un vistazo un evento de finanzas de uno de clima.
 * Las categorías aún sin fuente (isCategoryEnabled = false) caen al tono neutro.
 */
import {
  CircleDollarSign,
  CloudRain,
  Cpu,
  Fish,
  HeartPulse,
  Landmark,
  Mountain,
  Scale,
  Ship,
  Tag,
  TrendingUp,
  Users,
  Wheat,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type Tone =
  | "econ"
  | "clima"
  | "commodities"
  | "agri"
  | "fisheries"
  | "logistics"
  | "hazards"
  | "health"
  | "regulation"
  | "society"
  | "tech"
  | "neutral";

type Style = { short: string; tone: Tone; icon: LucideIcon };

const STYLES: Record<string, Style> = {
  economy_finance: { short: "Finanzas", tone: "econ", icon: Landmark },
  climate_environment: { short: "Clima", tone: "clima", icon: CloudRain },
  commodities_energy: { short: "Energía", tone: "commodities", icon: Zap },
  agri_food: { short: "Agro", tone: "agri", icon: Wheat },
  fisheries: { short: "Pesca", tone: "fisheries", icon: Fish },
  logistics_trade: { short: "Logística", tone: "logistics", icon: Ship },
  natural_hazards: { short: "Riesgos", tone: "hazards", icon: Mountain },
  health: { short: "Salud", tone: "health", icon: HeartPulse },
  regulation: { short: "Normas", tone: "regulation", icon: Scale },
  society: { short: "Sociedad", tone: "society", icon: Users },
  tech_networks: { short: "Redes", tone: "tech", icon: Cpu },
};

const NEUTRAL: Omit<Style, "short"> = { tone: "neutral", icon: Tag };

/** Rótulo corto del tema de la pregunta («Tipo de cambio», «Lluvia»); `null` si no hay uno conocido. */
const SUBCATEGORY_SHORT: Record<string, string> = {
  fx_daily: "Tipo de cambio",
  precipitation: "Lluvia",
  inflation_monthly: "Inflación",
  policy_rate: "Tasa",
  sovereign_spread: "Riesgo país",
  reserves: "Reservas",
  markets: "Mercados",
  activity: "Actividad",
  public_spending: "Gasto público",
  crypto_price: "Cripto",
  credit: "Crédito",
  credit_quality: "Cartera",
  lending_rates: "Tasas",
  tax_revenue: "Recaudación",
  public_procurement: "Compras públicas",
  construction: "Construcción",
  consumption: "Consumo",
  business_confidence: "Confianza",
  real_exchange_rate: "Tipo de cambio real",
  metals: "Metales",
  oil_gas: "Petróleo y gas",
  power_demand: "Demanda eléctrica",
  power_tariffs: "Tarifa eléctrica",
  wholesale_prices: "Precios mayoristas",
  coffee: "Café",
  season: "Temporada",
  fishmeal: "Harina de pescado",
  stock_assessment: "Stock pesquero",
  exports: "Exportaciones",
  freight: "Carga",
  tourism: "Turismo",
  air_traffic: "Tráfico aéreo",
  earthquakes: "Sismos",
  enso: "El Niño",
  epidemiology: "Epidemiología",
  rules: "Normas",
  rates_fees: "Tarifas",
  social_conflicts: "Conflictos",
  employment: "Empleo",
  stellar_network: "Stellar",
};

export function categoryStyle(id: string, fallbackLabel: string): Style {
  return STYLES[id] ?? { ...NEUTRAL, short: fallbackLabel };
}

/** Icono del evento: el del tema si lo hay (lluvia, tipo de cambio…) y si no, el de la categoría. */
const SUBCATEGORY_ICON: Record<string, LucideIcon> = {
  fx_daily: CircleDollarSign,
  precipitation: CloudRain,
  inflation_monthly: TrendingUp,
};

export function eventStyle(category: string, subcategory?: string): { tone: Tone; icon: LucideIcon } {
  const base = categoryStyle(category, "");
  return { tone: base.tone, icon: (subcategory ? SUBCATEGORY_ICON[subcategory] : undefined) ?? base.icon };
}

export function subcategoryShort(id: string): string | null {
  return SUBCATEGORY_SHORT[id] ?? null;
}

/** Clases de Tailwind por tono; los colores salen de los tokens `--tone-*` de globals.css. */
export const TONE_CLASS: Record<Tone, string> = {
  econ: "bg-tone-econ-soft text-tone-econ",
  clima: "bg-tone-clima-soft text-tone-clima",
  commodities: "bg-tone-commodities-soft text-tone-commodities",
  agri: "bg-tone-agri-soft text-tone-agri",
  fisheries: "bg-tone-fisheries-soft text-tone-fisheries",
  logistics: "bg-tone-logistics-soft text-tone-logistics",
  hazards: "bg-tone-hazards-soft text-tone-hazards",
  health: "bg-tone-health-soft text-tone-health",
  regulation: "bg-tone-regulation-soft text-tone-regulation",
  society: "bg-tone-society-soft text-tone-society",
  tech: "bg-tone-tech-soft text-tone-tech",
  neutral: "bg-muted text-muted-foreground",
};

/** Borde lateral del tono: marca la tarjeta de la pregunta con el color de su tema. */
export const TONE_ACCENT: Record<Tone, string> = {
  econ: "border-l-tone-econ",
  clima: "border-l-tone-clima",
  commodities: "border-l-tone-commodities",
  agri: "border-l-tone-agri",
  fisheries: "border-l-tone-fisheries",
  logistics: "border-l-tone-logistics",
  hazards: "border-l-tone-hazards",
  health: "border-l-tone-health",
  regulation: "border-l-tone-regulation",
  society: "border-l-tone-society",
  tech: "border-l-tone-tech",
  neutral: "border-l-border",
};

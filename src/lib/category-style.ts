/**
 * Etiqueta visual de cada categoría: icono, nombre corto y tono de color.
 * Sirve para distinguir de un vistazo un evento de finanzas de uno de clima.
 * Las categorías aún sin fuente (isCategoryEnabled = false) caen al tono neutro.
 */
import { CircleDollarSign, CloudRain, Landmark, Tag, TrendingUp, type LucideIcon } from "lucide-react";

export type Tone = "econ" | "clima" | "neutral";

type Style = { short: string; tone: Tone; icon: LucideIcon };

const STYLES: Record<string, Style> = {
  economy_finance: { short: "Finanzas", tone: "econ", icon: Landmark },
  climate_environment: { short: "Clima", tone: "clima", icon: CloudRain },
};

const NEUTRAL: Omit<Style, "short"> = { tone: "neutral", icon: Tag };

/** Rótulo corto del tema de la pregunta («Tipo de cambio», «Lluvia»); `null` si no hay uno conocido. */
const SUBCATEGORY_SHORT: Record<string, string> = {
  fx_daily: "Tipo de cambio",
  precipitation: "Lluvia",
  inflation_monthly: "Inflación",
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
  neutral: "bg-muted text-muted-foreground",
};

/** Borde lateral del tono: marca la tarjeta de la pregunta con el color de su tema. */
export const TONE_ACCENT: Record<Tone, string> = {
  econ: "border-l-tone-econ",
  clima: "border-l-tone-clima",
  neutral: "border-l-border",
};

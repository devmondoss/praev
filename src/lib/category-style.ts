/**
 * Etiqueta visual de cada categoría: icono, nombre corto y tono de color.
 * Sirve para distinguir de un vistazo un evento de finanzas de uno de clima.
 * Las categorías aún sin fuente (isCategoryEnabled = false) caen al tono neutro.
 */
import { Landmark, CloudRain, Tag, type LucideIcon } from "lucide-react";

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

export function subcategoryShort(id: string): string | null {
  return SUBCATEGORY_SHORT[id] ?? null;
}

/** Clases de Tailwind por tono; los colores salen de los tokens `--tone-*` de globals.css. */
export const TONE_CLASS: Record<Tone, string> = {
  econ: "bg-tone-econ-soft text-tone-econ",
  clima: "bg-tone-clima-soft text-tone-clima",
  neutral: "bg-muted text-muted-foreground",
};

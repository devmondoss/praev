import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { activeNavHref } from "@/components/ui/nav-items";

// Lee los tokens reales de globals.css (claro en :root, oscuro en .dark) para
// que el test no se desincronice.
const css = readFileSync(path.resolve(__dirname, "../../src/app/globals.css"), "utf8");
const block = (selector: string) => css.slice(css.indexOf(`\n${selector} {`), css.indexOf("}", css.indexOf(`\n${selector} {`)));
const THEMES = { claro: block(":root"), oscuro: block(".dark") } as const;
type Theme = keyof typeof THEMES;

const tokenOf = (theme: Theme) => (name: string) => {
  const match = THEMES[theme].match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`token --${name} no encontrado en el tema ${theme}`);
  return match[1];
};

/** Contraste WCAG 2.x entre dos colores hex. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe.each(Object.keys(THEMES) as Theme[])("contraste WCAG AA, tema %s", (theme) => {
  const token = tokenOf(theme);
  const grounds = ["background", "card"] as const;

  it("texto normal ≥ 4.5:1 sobre background y card", () => {
    for (const fg of ["foreground", "muted-foreground", "link", "warning"]) {
      for (const ground of grounds) {
        expect(contrast(token(fg), token(ground)), `${fg} sobre ${ground}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("pares de texto sobre rellenos y fondos suaves ≥ 4.5:1", () => {
    const pairs: [string, string][] = [
      ["primary-foreground", "primary"],
      ["secondary-foreground", "secondary"],
      ["accent-foreground", "accent"],
      ["muted-foreground", "muted"],
      ["foreground", "muted"],
      ["warning", "warning-soft"],
      ["tone-econ", "tone-econ-soft"],
      ["tone-clima", "tone-clima-soft"],
      ["tone-commodities", "tone-commodities-soft"],
      ["tone-agri", "tone-agri-soft"],
      ["tone-fisheries", "tone-fisheries-soft"],
      ["tone-logistics", "tone-logistics-soft"],
      ["tone-hazards", "tone-hazards-soft"],
      ["tone-health", "tone-health-soft"],
      ["tone-regulation", "tone-regulation-soft"],
      ["tone-society", "tone-society-soft"],
      ["tone-tech", "tone-tech-soft"],
    ];
    for (const [fg, bg] of pairs) {
      expect(contrast(token(fg), token(bg)), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  // El contorno de foco lleva `outline-offset: 2px`: queda sobre el fondo de la página
  // aunque el control esté relleno con primary.
  it("anillo de foco ≥ 3:1 frente a los fondos donde puede aparecer", () => {
    for (const ground of [...grounds, "muted", "secondary"]) {
      expect(contrast(token("ring"), token(ground)), `ring sobre ${ground}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("el relleno primary se distingue de background y card (≥ 3:1, estado activo)", () => {
    expect(contrast(token("primary"), token("background"))).toBeGreaterThanOrEqual(3);
    expect(contrast(token("primary"), token("card"))).toBeGreaterThanOrEqual(3);
  });
});

describe("la fórmula de contraste", () => {
  it("da los valores de referencia", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });
});

describe("navegación activa", () => {
  it("marca Radar en / y en el detalle de una pregunta", () => {
    expect(activeNavHref("/")).toBe("/");
    expect(activeNavHref("/q/3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c")).toBe("/");
  });

  it("marca por prefijo de segmento, sin confundir rutas parecidas", () => {
    expect(activeNavHref("/makers")).toBe("/makers");
    expect(activeNavHref("/makers/GBM6H4")).toBe("/makers");
    expect(activeNavHref("/makersx")).toBeNull();
    expect(activeNavHref("/methodology")).toBe("/methodology");
    expect(activeNavHref("/verify/abc")).toBeNull();
    expect(activeNavHref(null)).toBeNull();
  });
});

describe("preferencia de tema", () => {
  it("la clave es una cadena real (un módulo cliente la exportaría como referencia)", async () => {
    const { THEME_KEY } = await import("@/lib/theme");
    expect(THEME_KEY).toBe("praev-theme");
  });
});

// Etiquetas de color por categoría: toda categoría con fuente debe tener un estilo propio.
import { describe, expect, it } from "vitest";

import { CATEGORIES, type CategoryId, isCategoryEnabled } from "@/domain/questions/categories";
import { categoryStyle, eventStyle, subcategoryShort, TONE_ACCENT, TONE_CLASS } from "@/lib/category-style";

describe("estilo de categoría", () => {
  it("cada categoría habilitada tiene tono propio (no neutro) y nombre corto", () => {
    const enabled = (Object.keys(CATEGORIES) as CategoryId[]).filter(isCategoryEnabled);
    expect(enabled.length).toBeGreaterThan(0);
    for (const id of enabled) {
      const style = categoryStyle(id, CATEGORIES[id].label);
      expect(style.tone, id).not.toBe("neutral");
      expect(style.short.length, id).toBeGreaterThan(0);
    }
  });

  it("las habilitadas se distinguen entre sí por tono", () => {
    const enabled = (Object.keys(CATEGORIES) as CategoryId[]).filter(isCategoryEnabled);
    const tones = enabled.map((id) => categoryStyle(id, "").tone);
    expect(new Set(tones).size).toBe(tones.length);
  });

  it("una categoría desconocida cae al tono neutro con su propio rótulo", () => {
    expect(categoryStyle("otra", "Otra cosa")).toMatchObject({ short: "Otra cosa", tone: "neutral" });
    expect(TONE_CLASS.neutral).toContain("bg-muted");
  });

  it("rotula los temas conocidos y no inventa los demás", () => {
    expect(subcategoryShort("fx_daily")).toBe("Tipo de cambio");
    expect(subcategoryShort("precipitation")).toBe("Lluvia");
    expect(subcategoryShort("nada")).toBeNull();
  });

  it("el icono del evento sale del tema y cae al de la categoría", () => {
    const rain = eventStyle("climate_environment", "precipitation");
    const fx = eventStyle("economy_finance", "fx_daily");
    expect(rain.icon).not.toBe(fx.icon);
    expect(eventStyle("economy_finance", "desconocido").icon).toBe(categoryStyle("economy_finance", "").icon);
    expect(eventStyle("climate_environment").tone).toBe("clima");
  });

  it("cada tono tiene un borde lateral propio", () => {
    expect(TONE_ACCENT.econ).not.toBe(TONE_ACCENT.clima);
    for (const accent of Object.values(TONE_ACCENT)) expect(accent).toMatch(/^border-l-/);
  });
});

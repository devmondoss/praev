import { describe, expect, it } from "vitest";

import { GLOSSARY } from "@/lib/glossary";
import { ONBOARDING_SLIDES } from "@/lib/onboarding";
import { HERO_STEPS, HERO_SUBTITLE, NO_BETS_LINE, questionGuide, questionGuideKind, TRUST_POINTS, WALLET_LINE } from "@/lib/welcome";
import { SHARE_DESCRIPTION, TAGLINE } from "@/lib/share";

describe("guía corta de la pregunta", () => {
  it("elige la guía según el estado y la hora de cierre", () => {
    expect(questionGuideKind("OPEN", true)).toBe("open");
    expect(questionGuideKind("OPEN", false)).toBe("closed");
    expect(questionGuideKind("RESOLVED", false)).toBe("resolved");
    expect(questionGuideKind("INVALID", false)).toBe("void");
    expect(questionGuideKind("CANCELLED", false)).toBe("void");
  });

  it("una pregunta abierta invita a firmar y una cerrada no", () => {
    expect(questionGuide("open", false).lines.join(" ")).toMatch(/firma con tu wallet/);
    expect(questionGuide("closed", false).lines.join(" ")).not.toMatch(/firma/i);
  });

  it("avisa que una pregunta DEMO no cuenta en rankings reales, y una LIVE no lo dice", () => {
    for (const kind of ["open", "closed", "resolved", "void"] as const) {
      expect(questionGuide(kind, true).lines.join(" ")).toMatch(/DEMO/);
      expect(questionGuide(kind, false).lines.join(" ")).not.toMatch(/DEMO/);
    }
  });

  it("es breve: una línea corta por estado", () => {
    for (const kind of ["open", "closed", "resolved", "void"] as const) {
      expect(questionGuide(kind, false).lines.join(" ").length).toBeLessThanOrEqual(70);
    }
  });
});

describe("textos mínimos", () => {
  it("los pasos de la introducción son frases cortas (el aviso legal del último paso es la excepción)", () => {
    for (const slide of ONBOARDING_SLIDES.slice(0, -1)) {
      expect(slide.title.length).toBeLessThanOrEqual(32);
      expect(slide.body.length).toBeLessThanOrEqual(70);
    }
  });

  it("el glosario define cada término en una frase corta, sin cifras inventadas", () => {
    for (const [key, entry] of Object.entries(GLOSSARY)) {
      expect(entry.term, key).not.toBe("");
      expect(entry.text.length, key).toBeGreaterThan(30);
      expect(entry.text.length, key).toBeLessThanOrEqual(100);
    }
    expect(Object.keys(GLOSSARY)).toEqual(expect.arrayContaining(["ancla", "sellar", "brier", "skill", "umbral", "selladas", "consenso"]));
  });
});

describe("franja de confianza de la portada (ADR-046)", () => {
  it("dice «sin apuestas» y nada de mercado ni de apostar", () => {
    expect(TRUST_POINTS).toContain("Sin apuestas");
    expect(TRUST_POINTS).toContain("Stellar Testnet");
    expect(NO_BETS_LINE).toBe("Nadie pone dinero sobre un resultado.");
    expect(`${TRUST_POINTS.join(" ")} ${NO_BETS_LINE} ${WALLET_LINE}`).not.toMatch(/mercado|apuesta tu|apostar|ganar dinero/i);
  });
});

describe("la portada se entiende de un vistazo (ADR-048)", () => {
  it("el subtítulo pone ejemplos concretos y el recorrido son tres pasos cortos", () => {
    expect(HERO_SUBTITLE).toMatch(/dólar/);
    expect(HERO_SUBTITLE).toMatch(/Piura/);
    expect(HERO_STEPS).toHaveLength(3);
    for (const step of HERO_STEPS) {
      expect(step.title.length).toBeLessThanOrEqual(20);
      expect(step.body.length).toBeLessThanOrEqual(50);
    }
  });

  it("la descripción para compartir define el producto sin país, dominio ni stack, y cabe en la vista previa", () => {
    expect(TAGLINE).toBe("Anticipa lo que importa");
    expect(SHARE_DESCRIPTION).not.toMatch(/Perú|Piura|dólar|lluvia|Stellar|Soroban|Next/i);
    expect(SHARE_DESCRIPTION.length).toBeLessThanOrEqual(160);
  });
});

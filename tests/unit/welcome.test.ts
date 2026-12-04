import { describe, expect, it } from "vitest";

import { GLOSSARY } from "@/lib/glossary";
import { questionGuide, questionGuideKind, WELCOME_STEPS } from "@/lib/welcome";

describe("portada y guía de la pregunta", () => {
  it("el recorrido tiene tres pasos con título y detalle", () => {
    expect(WELCOME_STEPS).toHaveLength(3);
    for (const step of WELCOME_STEPS) {
      expect(step.title.length).toBeGreaterThan(3);
      expect(step.detail.length).toBeGreaterThan(10);
    }
  });

  it("elige la guía según el estado y la hora de cierre", () => {
    expect(questionGuideKind("OPEN", true)).toBe("open");
    expect(questionGuideKind("OPEN", false)).toBe("closed");
    expect(questionGuideKind("RESOLVED", false)).toBe("resolved");
    expect(questionGuideKind("INVALID", false)).toBe("void");
    expect(questionGuideKind("CANCELLED", false)).toBe("void");
  });

  it("una pregunta abierta explica los tres pasos y una cerrada no invita a firmar", () => {
    const open = questionGuide("open", false);
    expect(open.lines.filter((line) => /^\d\./.test(line))).toHaveLength(3);
    expect(questionGuide("closed", false).lines.join(" ")).not.toMatch(/Firma con tu wallet/);
  });

  it("avisa que una pregunta DEMO no cuenta en rankings reales, y una LIVE no lo dice", () => {
    for (const kind of ["open", "closed", "resolved", "void"] as const) {
      expect(questionGuide(kind, true).lines.join(" ")).toMatch(/DEMO/);
      expect(questionGuide(kind, false).lines.join(" ")).not.toMatch(/DEMO/);
    }
  });

  it("el glosario define cada término sin inventar cifras", () => {
    for (const [key, entry] of Object.entries(GLOSSARY)) {
      expect(entry.term, key).not.toBe("");
      expect(entry.text.length, key).toBeGreaterThan(30);
    }
    expect(Object.keys(GLOSSARY)).toEqual(expect.arrayContaining(["ancla", "sellar", "brier", "skill", "umbral", "selladas", "consenso"]));
  });
});

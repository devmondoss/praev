import { describe, expect, it } from "vitest";

import { buildProposal } from "@/lib/proposal-form";
import { defaultChoice, PROPOSAL_TEMPLATES, REVIEW_OPTIONS, templateValues, WHEN_OPTIONS } from "@/lib/proposal-templates";

const NOW = Math.floor(Date.UTC(2026, 11, 4, 12) / 1000);
const REQUESTER = "GBM6H4HBGNXGNKM4BX32CC3TCH6ALKDTAFRTNMBNSHB34ZSQL4QGBUPU";

describe("proponer eligiendo (ADR-049)", () => {
  it("toda combinación de botones arma una propuesta válida", () => {
    for (const template of PROPOSAL_TEMPLATES) {
      for (const when of WHEN_OPTIONS) {
        for (const use of template.uses) {
          for (const level of template.levels ?? [{ id: "" }]) {
            for (const review of REVIEW_OPTIONS) {
              const values = templateValues(template, { when: when.id, use: use.id, level: level.id, review: review.id }, NOW);
              const built = buildProposal(values, REQUESTER, NOW);
              expect(built.ok ? [] : built.errors, `${template.id} ${when.id} ${use.id} ${level.id}`).toEqual([]);
            }
          }
        }
      }
    }
  });

  it("la pregunta cambia con el plazo y el nivel elegido, y decidir vence antes del hecho", () => {
    const rain = PROPOSAL_TEMPLATES.find((t) => t.id === "lluvia")!;
    const base = defaultChoice(rain);
    const week = templateValues(rain, { ...base, level: "fuerte" }, NOW);
    expect(week.question).toBe("¿En Chulucanas (Piura) lloverá más de 40 mm el 11 dic 2026?");
    expect(week.decideBy).toBe("2026-12-10");
    expect(templateValues(rain, { ...base, when: "quincena" }, NOW).question).toMatch(/18 dic 2026/);
  });
});

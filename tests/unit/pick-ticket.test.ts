import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { sealThesis, THESIS_SCHEMA, type ThesisPayload } from "@/domain/forecasts/thesis";
import {
  barcodeBars,
  closesParts,
  formatBps,
  type PickTicketInput,
  pickTicketModel,
  shortId,
} from "@/lib/pick-ticket";

import { fx, PET, rain, TAKER } from "../helpers/specs";

const FORECASTER = TAKER;

async function thesisFor(question: PickTicketInput["question"], overrides: Partial<ThesisPayload> = {}) {
  return sealThesis({
    schema: THESIS_SCHEMA,
    questionId: question.id,
    forecaster: FORECASTER,
    seq: 1,
    kind: "human",
    probabilityBps: 7000,
    anchorBps: 5000,
    factors: [{ label: "Lluvias sobre lo normal", direction: "up" }],
    evidence: [],
    changeMyMind: "",
    note: "",
    informationCutoff: question.closesAt - 60,
    agent: null,
    salt: "a".repeat(64),
    ...overrides,
  });
}

async function input(question = rain(), revealed = false): Promise<PickTicketInput> {
  const { thesis, commitment } = await thesisFor(question);
  return {
    question,
    forecaster: FORECASTER,
    seq: 1,
    kind: "human",
    commitment,
    ledger: null,
    txHash: null,
    revealed: revealed ? thesis : null,
  };
}

describe("pickTicketModel", () => {
  it("sellada: no expone probabilidad ni factores y lo dice para lectores de pantalla", async () => {
    const model = pickTicketModel(await input());
    expect(model.state).toBe("sealed");
    const p = model.fields.find((f) => f.key === "p");
    const factors = model.fields.find((f) => f.key === "factors");
    expect(p?.value).not.toMatch(/\d/);
    expect(p?.spoken).toMatch(/sellada hasta el cierre/);
    expect(factors?.value).not.toMatch(/\d/);
    expect(JSON.stringify(model)).not.toContain("70%");
    expect(model.note).toMatch(/se revela al cierre/i);
  });

  it("revelada: muestra la probabilidad exacta y el número de factores", async () => {
    const model = pickTicketModel(await input(rain(), true));
    expect(model.state).toBe("revealed");
    expect(model.fields.find((f) => f.key === "p")?.value).toBe("70%");
    expect(model.fields.find((f) => f.key === "factors")?.value).toBe("1");
  });

  it("rechaza una tesis revelada de otra pregunta", async () => {
    const base = await input();
    const { thesis } = await thesisFor(fx());
    expect(() => pickTicketModel({ ...base, revealed: thesis })).toThrow(/no corresponde/);
  });

  it("DEMO queda marcada y la palabra grande sale de la subcategoría", async () => {
    const demo = pickTicketModel(await input());
    expect(demo.demo).toBe(true);
    expect(demo.fields.find((f) => f.key === "mode")?.value).toBe("DEMO");
    expect(demo.glyph).toBe("LLUVIA");
    expect(demo.place).toBe("Piura, Perú");

    const live = pickTicketModel(await input(fx()));
    expect(live.demo).toBe(false);
    expect(live.glyph).toBe("FX");
    expect(live.subtitle).toBe("Tipo de cambio");
    expect(live.place).toBe("Perú");
  });

  it("subcategoría sin palabra propia usa la primera palabra de la macro", async () => {
    const model = pickTicketModel(await input({ ...rain(), category: "fisheries", subcategory: "season" }));
    expect(model.glyph).toBe("PESCA");
    expect(model.subtitle).toBe("Pesca");
  });

  it("sin ledger ni tx no inventa confirmación", async () => {
    const model = pickTicketModel(await input());
    expect(model.fields.find((f) => f.key === "ledger")).toMatchObject({ value: "—", spoken: "sin confirmar" });
    expect(model.footer.find((f) => f.label === "Tx")?.value).toBe("Pendiente");
    expect(model.txHash).toBeNull();
  });

  it("con ledger y tx los muestra", async () => {
    const tx = "b".repeat(64);
    const model = pickTicketModel({ ...(await input()), ledger: 1_234_567, txHash: tx });
    expect(model.fields.find((f) => f.key === "ledger")?.value).toBe("1234567");
    expect(model.footer.find((f) => f.label === "Tx")?.value).toBe("bbbb…bbbb");
    expect(model.txHash).toBe(tx);
  });
});

describe("piezas del boleto", () => {
  it("cierre en hora de Lima partido en día, mes y hora", () => {
    expect(closesParts(PET("2026-12-04T18:00:00"))).toMatchObject({ day: "04", month: "DIC", time: "18:00" });
    // 23:30 PET ya es el día siguiente en UTC: se muestra el día de Lima.
    expect(closesParts(PET("2026-12-31T23:30:00"))).toMatchObject({ day: "31", month: "DIC", time: "23:30" });
  });

  it("probabilidad en porcentaje sin redondear", () => {
    expect(formatBps(7000)).toBe("70%");
    expect(formatBps(6250)).toBe("62,5%");
    expect(formatBps(1)).toBe("0,01%");
    expect(formatBps(10_000)).toBe("100%");
  });

  it("acorta identificadores largos y deja los cortos", () => {
    expect(shortId("GABCDEFGHIJKLMNOP")).toBe("GABC…MNOP");
    expect(shortId("ABC")).toBe("ABC");
  });

  it("código de barras determinista, una barra por nibble y distinto por compromiso", () => {
    const a = barcodeBars("0f".repeat(32));
    expect(a).toHaveLength(64);
    expect(barcodeBars("0f".repeat(32))).toEqual(a);
    expect(barcodeBars("f0".repeat(32))).not.toEqual(a);
    for (let i = 1; i < a.length; i++) expect(a[i].x).toBeGreaterThan(a[i - 1].x + a[i - 1].width);
    expect(() => barcodeBars("xyz")).toThrow(/compromiso inválido/);
  });
});

describe("contraste del boleto", () => {
  const css = readFileSync(path.resolve(__dirname, "../../src/app/globals.css"), "utf8");
  const start = css.indexOf("\n.pick-ticket {");
  const block = css.slice(start, css.indexOf("}", start));
  const token = (name: string) => {
    const match = block.match(new RegExp(`--ticket-${name}:\\s*(#[0-9a-fA-F]{6})`));
    if (!match) throw new Error(`--ticket-${name} no encontrado`);
    return match[1];
  };
  const contrast = (a: string, b: string) => {
    const lum = (hex: string) => {
      const [r, g, bl] = [1, 3, 5].map((i) => {
        const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  it("tinta y tinta suave ≥ 4.5:1 sobre el papel y cada tono holográfico", () => {
    const grounds = ["paper", "holo-1", "holo-2", "holo-3", "holo-4", "holo-5"];
    for (const fg of ["ink", "ink-soft"]) {
      for (const ground of grounds) {
        expect(contrast(token(fg), token(ground)), `${fg} sobre ${ground}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

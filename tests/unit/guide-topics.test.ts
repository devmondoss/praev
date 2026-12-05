import { describe, expect, it } from "vitest";

import { guideTopics } from "@/lib/guide-topics";
import type { RadarQuestion } from "@/lib/radar";

import { fx, rain } from "../helpers/specs";

const item = (spec: RadarQuestion["spec"], mode: "LIVE" | "DEMO" = "LIVE"): RadarQuestion => ({
  id: spec.id,
  spec: { ...spec, mode },
  status: "OPEN",
  createdTx: null,
  sealedMakers: 0,
});

describe("temas de la Guía (ADR-049)", () => {
  it("salen de las preguntas LIVE publicadas, con sus fuentes; las DEMO no cuentan", () => {
    const now = fx().closesAt - 3600;
    const topics = guideTopics([item(fx()), item(rain(), "DEMO")], now);
    expect(topics).toEqual([{ category: fx().category, open: 1, total: 1, sources: [fx().source.name] }]);
    expect(guideTopics([item(fx())], fx().closesAt + 1)[0]!.open).toBe(0);
    expect(guideTopics([], now)).toEqual([]);
  });
});

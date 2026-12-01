import { z } from "zod";

import { parseScaled } from "../decimal";
import type { Observation } from "../rule";
import { unixSeconds, uuidLower } from "@/lib/schemas/common";

export const FIXTURE_SCHEMA = "praev.fixture.v1";

const fixtureSchema = z.strictObject({
  schema: z.literal(FIXTURE_SCHEMA),
  label: z.literal("Simulación técnica, no observación oficial"),
  questionId: uuidLower,
  observations: z.array(z.strictObject({ start: unixSeconds, end: unixSeconds, value: z.string().nullable() })),
});

export type Fixture = z.infer<typeof fixtureSchema>;

/** Fixture de una pregunta DEMO: observaciones etiquetadas, valores como texto decimal. */
export function parseFixture(bytes: Uint8Array, opts: { questionId: string; scale: number }): Observation[] {
  const fixture = fixtureSchema.parse(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)));
  if (fixture.questionId !== opts.questionId) throw new Error("el fixture es de otra pregunta");
  return fixture.observations.map((o) => ({
    start: o.start,
    end: o.end,
    value: o.value === null ? null : parseScaled(o.value, opts.scale),
  }));
}

/** Fixture por defecto del escenario DEMO (02-mvp/03): 12 mm + 16 mm = 28 mm, dos intervalos completos. */
export function defaultRainFixture(questionId: string, observationStart: number, observationEnd: number, values: string[]): Fixture {
  const span = (observationEnd - observationStart) / values.length;
  if (!Number.isInteger(span)) throw new Error("la ventana no se divide en intervalos enteros");
  return {
    schema: FIXTURE_SCHEMA,
    label: "Simulación técnica, no observación oficial",
    questionId,
    observations: values.map((value, i) => ({
      start: observationStart + i * span,
      end: observationStart + (i + 1) * span,
      value,
    })),
  };
}

/**
 * Lenguaje de una probabilidad (01-product/03-forecast-form). Puro: traduce puntos base a una frase
 * corta y a «de cada 10». Ayuda a elegir el número, no lo propone ni lo corrige.
 */
export type ProbabilityTone = "no" | "lean-no" | "even" | "lean-yes" | "yes";

const BANDS: readonly { upTo: number; word: string; tone: ProbabilityTone }[] = [
  { upTo: 500, word: "Casi imposible", tone: "no" },
  { upTo: 2000, word: "Muy improbable", tone: "no" },
  { upTo: 4000, word: "Improbable", tone: "lean-no" },
  { upTo: 6000, word: "Parejo", tone: "even" },
  { upTo: 8000, word: "Probable", tone: "lean-yes" },
  { upTo: 9500, word: "Muy probable", tone: "yes" },
  { upTo: 10_000, word: "Casi seguro", tone: "yes" },
];

/** Cada banda incluye su tope: 5 % es «casi imposible», 40 % «improbable», 60 % «parejo». */
export function probabilityBand(bps: number): { word: string; tone: ProbabilityTone } {
  const clamped = Math.min(10_000, Math.max(0, bps));
  const band = BANDS.find((b) => clamped <= b.upTo) ?? BANDS[BANDS.length - 1];
  return { word: band.word, tone: band.tone };
}

/** «De cada 10 veces que dices 70 %, deberían ocurrir unas 7»: la calibración en una frase. */
export function calibrationLine(bps: number): string {
  const clamped = Math.min(10_000, Math.max(0, bps));
  const of10 = Math.round(clamped / 1000);
  if (of10 === 0) return "Casi nunca debería ocurrir: 0 de cada 10 veces.";
  if (of10 === 10) return "Casi siempre debería ocurrir: 10 de cada 10 veces.";
  return `Si dices esto en 10 preguntas parecidas, debería ocurrir en unas ${of10}.`;
}

/**
 * Temas de la Guía (ADR-049): salen de las preguntas publicadas, así la lista de temas y fuentes no
 * se queda atrás cuando crece el catálogo. Solo LIVE; las DEMO no cuentan.
 */
import { phaseOf, type RadarQuestion } from "./radar";

export type GuideTopic = { category: string; open: number; total: number; sources: string[] };

export function guideTopics(questions: RadarQuestion[], now: number): GuideTopic[] {
  const byCategory = new Map<string, { open: number; total: number; sources: Map<string, number> }>();
  for (const q of questions) {
    if (q.spec.mode !== "LIVE") continue;
    const topic = byCategory.get(q.spec.category) ?? { open: 0, total: 0, sources: new Map<string, number>() };
    topic.total += 1;
    if (phaseOf(q, now) === "open") topic.open += 1;
    topic.sources.set(q.spec.source.name, (topic.sources.get(q.spec.source.name) ?? 0) + 1);
    byCategory.set(q.spec.category, topic);
  }
  return [...byCategory]
    .map(([category, t]) => ({
      category,
      open: t.open,
      total: t.total,
      // La fuente que más preguntas resuelve va primero.
      sources: [...t.sources].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name),
    }))
    .sort((a, b) => b.open - a.open || a.category.localeCompare(b.category));
}

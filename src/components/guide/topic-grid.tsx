import Link from "next/link";

import { categoryStyle, TONE_CLASS } from "@/lib/category-style";
import { guideTopics } from "@/lib/guide-topics";
import { categoryLabel, radarHref } from "@/lib/radar";
import { cn } from "@/lib/utils";
import { requestNow } from "@/server/clock";
import { getDb } from "@/server/db/client";
import { postgresDb } from "@/server/db/sql";
import { loadRadar } from "@/server/radar";

/** Fuentes a la vista por tema; el resto se cuenta. */
const SHOWN = 3;

async function load() {
  // Hora y datos por petición, fuera del try: la señal de render dinámico no se debe capturar.
  const now = await requestNow();
  try {
    return guideTopics(await loadRadar(postgresDb(getDb())), now);
  } catch (error) {
    console.error("guía: no se pudieron leer los temas", error instanceof Error ? error.message : error);
    return null;
  }
}

/** Elegir un tema lleva a sus preguntas; cada tarjeta dice quién decide la respuesta. */
export async function TopicGrid() {
  const topics = await load();
  if (!topics || topics.length === 0) {
    return <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Los temas no están disponibles ahora. Cada pregunta nombra su fuente en su ficha.</p>;
  }
  return (
    <ul className="grid grid-cols-2 gap-3">
      {topics.map((topic) => {
        const style = categoryStyle(topic.category, categoryLabel(topic.category));
        const Icon = style.icon;
        const rest = topic.sources.length - SHOWN;
        return (
          <li key={topic.category}>
            <Link
              href={radarHref({ mode: "all", state: topic.open > 0 ? "open" : "all", category: topic.category as never })}
              className="flex h-full flex-col gap-2 rounded-xl border bg-card p-3 hover:border-foreground"
            >
              <span aria-hidden="true" className={cn("flex size-9 items-center justify-center rounded-lg", TONE_CLASS[style.tone])}>
                <Icon className="size-4" />
              </span>
              <span className="text-sm font-semibold leading-tight">{categoryLabel(topic.category)}</span>
              <span className="text-xs text-muted-foreground">{topic.open === 1 ? "1 abierta" : `${topic.open} abiertas`}</span>
              <span className="text-xs leading-4 text-muted-foreground">
                Decide: {topic.sources.slice(0, SHOWN).join(", ")}
                {rest > 0 ? ` y ${rest} más` : ""}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

import { Bot } from "lucide-react";

import { SectionRule } from "./stat-grid";

const BEARING = { toward_yes: "↑ hacia SÍ", toward_no: "↓ hacia NO", neutral: "• neutral" } as const;

/**
 * Brief de evidencia del agente (HU-49): el mismo resumen para todos, sin probabilidad sugerida,
 * revisado y publicado por el operador. Dice qué modelo lo generó y con qué corte.
 */
export function BriefBlock({
  brief,
}: {
  brief: {
    items: { evidenceId: string; summary: string; bearing: keyof typeof BEARING }[];
    dataNotes: string[];
    limitations: string[];
    model: string;
    provider: string | null;
    cutoff: number;
  };
}) {
  return (
    <section aria-labelledby="brief" className="flex flex-col gap-3">
      <SectionRule id="brief" title="Brief de evidencia" />
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Bot aria-hidden="true" className="size-4" />
        Generado por IA ({brief.model}{brief.provider ? ` · ${brief.provider}` : ""}), igual para todos y sin una probabilidad sugerida.
      </p>
      <ul className="flex flex-col gap-px border bg-border">
        {brief.items.map((item) => (
          <li key={item.evidenceId} className="flex flex-col gap-1 bg-background p-3 text-sm">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{BEARING[item.bearing]}</span>
            {item.summary}
          </li>
        ))}
      </ul>
      {[...brief.dataNotes, ...brief.limitations].length > 0 ? (
        <ul className="list-inside list-disc text-xs leading-5 text-muted-foreground">
          {[...brief.dataNotes, ...brief.limitations].map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

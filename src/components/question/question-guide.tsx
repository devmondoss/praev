import { Info } from "lucide-react";

import { questionGuide, type QuestionGuideKind } from "@/lib/welcome";

/** Caja corta bajo el título de la pregunta: qué se puede hacer aquí ahora, según su estado. */
export function QuestionGuide({ kind, demo }: { kind: QuestionGuideKind; demo: boolean }) {
  const { heading, lines } = questionGuide(kind, demo);
  return (
    <aside aria-label="Cómo participar" className="flex gap-3 border border-dashed bg-muted/40 p-3">
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-link" />
      <div className="flex flex-col gap-1">
        <p className="text-xs font-bold uppercase tracking-wider">{heading}</p>
        <ul className="flex flex-col gap-1 text-[13px] leading-5 text-muted-foreground">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

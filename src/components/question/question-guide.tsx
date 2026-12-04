import { Info } from "lucide-react";

import { questionGuide, type QuestionGuideKind } from "@/lib/welcome";

/** Una línea bajo el título: qué se puede hacer en esta pregunta ahora. */
export function QuestionGuide({ kind, demo }: { kind: QuestionGuideKind; demo: boolean }) {
  const { lines } = questionGuide(kind, demo);
  return (
    <aside aria-label="Cómo participar" className="flex items-start gap-2 border border-dashed bg-muted/40 px-3 py-2">
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-link" />
      <p className="text-[13px] leading-5 text-muted-foreground">{lines.join(" ")}</p>
    </aside>
  );
}

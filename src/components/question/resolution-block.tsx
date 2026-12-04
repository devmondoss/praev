import { ArrowRight, ExternalLink } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

const LABEL = { YES: "SÍ", NO: "NO", INVALID: "INVALIDADA" } as const;

/** Resultado de una pregunta terminal, con su evidencia anclada. */
export function ResolutionBlock({
  resolution,
  proofHref,
  verifyHref,
  sourceLabel,
  demo,
}: {
  resolution: { outcome: "YES" | "NO" | "INVALID"; evidenceHash: string; explorer: string };
  proofHref: string;
  verifyHref: string;
  sourceLabel: string;
  demo: boolean;
}) {
  const invalid = resolution.outcome === "INVALID";
  return (
    <section aria-label="Resultado" className={cn("flex flex-col gap-3 rounded-xl border p-4", invalid ? "border-warning/50 bg-warning-soft" : "bg-primary text-primary-foreground")}>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">{demo ? "Resultado de demostración" : "Resultado oficial"}</p>
        <p className="font-heading text-4xl font-bold leading-none">{LABEL[resolution.outcome]}</p>
      </div>
      <p className="text-sm leading-5 opacity-90">
        {invalid ? "La pregunta se invalidó y no cuenta para la puntuación." : `Resuelta con ${sourceLabel}.`}
      </p>
      <Link
        href={verifyHref}
        className={cn(
          "inline-flex min-h-11 w-fit items-center gap-2 rounded-lg px-3 text-sm font-semibold underline underline-offset-4",
          invalid ? "text-foreground" : "bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20",
        )}
      >
        Comprobar el resultado
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
      <details className="border-t border-current/20 pt-2 text-sm">
        <summary className="min-h-11 cursor-pointer py-2 font-medium">Ver registro técnico</summary>
        <div className="flex flex-col gap-2 pb-2">
          <p className="break-all font-mono text-xs opacity-80">Hash de evidencia: {resolution.evidenceHash}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm underline underline-offset-4">
            <a href={resolution.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1">
              Transacción de resolución <ExternalLink aria-hidden="true" className="size-3.5" />
            </a>
            <a href={proofHref} className="inline-flex min-h-11 items-center">
              Prueba completa (JSON)
            </a>
          </div>
        </div>
      </details>
    </section>
  );
}

import { ExternalLink } from "lucide-react";

import { cn } from "@/lib/utils";

const LABEL = { YES: "SÍ", NO: "NO", INVALID: "INVALIDADA" } as const;

/** Resultado de una pregunta terminal, con su evidencia anclada. */
export function ResolutionBlock({
  resolution,
  proofHref,
}: {
  resolution: { outcome: "YES" | "NO" | "INVALID"; evidenceHash: string; explorer: string };
  proofHref: string;
}) {
  const invalid = resolution.outcome === "INVALID";
  return (
    <section aria-label="Resultado" className={cn("flex flex-col gap-2 border p-4", invalid ? "border-warning/50 bg-warning-soft" : "bg-primary text-primary-foreground")}>
      <p className="text-[11px] font-semibold uppercase tracking-widest opacity-80">Resultado</p>
      <p className="font-heading text-3xl font-bold">{LABEL[resolution.outcome]}</p>
      {invalid ? <p className="text-xs">La pregunta se invalidó: no cuenta para ninguna puntuación.</p> : null}
      <p className="break-all font-mono text-[11px] opacity-80">evidence_hash {resolution.evidenceHash}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs underline underline-offset-4">
        <a href={resolution.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1">
          Transacción de resolución <ExternalLink aria-hidden="true" className="size-3" />
        </a>
        <a href={proofHref}>Manifest y prueba (JSON)</a>
      </div>
    </section>
  );
}

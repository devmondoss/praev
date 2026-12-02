import Link from "next/link";
import { ChevronRight, Clock, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { CategoryTag } from "@/components/ui/category-tag";
import {
  countryName,
  displayTitle,
  distanceLabel,
  formatPetShort,
  PHASE_LABEL,
  type Phase,
  type RadarQuestion,
  signalBrief,
} from "@/lib/radar";

/** Cierre en una línea: «Cierra en 5 h» / «Cerró hace 2 d» según la fase. */
function closingText(phase: Phase, closesAt: number, now: number): string {
  if (phase === "open") return `Cierra en ${distanceLabel(now, closesAt)}`;
  if (phase === "cancelled") return "Cancelada";
  return `Cerró hace ${distanceLabel(closesAt, now)}`;
}

/**
 * Tarjeta del Radar: toda ella es el enlace a la pregunta (el título lo estira).
 * Arriba, dos etiquetas con color (tema y modo); abajo, solo cierre y tesis.
 * La etiqueta DEMO va siempre visible y antes del título. La prueba on-chain
 * vive en el detalle, no aquí.
 */
export function RadarCard({ question, phase, now }: { question: RadarQuestion; phase: Phase; now: number }) {
  const { spec } = question;
  const demo = spec.mode === "DEMO";
  const closesIso = new Date(spec.closesAt * 1000).toISOString();

  return (
    <article className="relative flex flex-col gap-3 border bg-card p-4 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:border-foreground">
      <div className="flex flex-wrap items-center gap-1.5">
        <CategoryTag category={spec.category} subcategory={spec.subcategory} />
        {demo ? (
          <Badge variant="outline" className="border-warning/40 bg-warning-soft font-semibold text-warning">
            DEMO
          </Badge>
        ) : (
          <Badge variant="secondary" className="font-semibold">
            LIVE
          </Badge>
        )}
        {phase !== "open" ? <Badge variant="outline">{PHASE_LABEL[phase]}</Badge> : null}
        <span className="ml-auto text-[11px] text-muted-foreground">{countryName(spec.country)}</span>
      </div>

      <h3 className="text-base font-bold leading-snug">
        <Link href={`/q/${question.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
          {displayTitle(spec.title)}
          <span className="sr-only">. Abrir la pregunta</span>
        </Link>
      </h3>

      <div className="flex items-center justify-between gap-3 text-[13px] text-muted-foreground">
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <Clock aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="font-medium text-foreground">{closingText(phase, spec.closesAt, now)}</span>
          <time dateTime={closesIso} className="hidden font-mono text-xs sm:inline">
            {formatPetShort(spec.closesAt)}
          </time>
        </p>
        <p className="flex shrink-0 items-center gap-1.5">
          <Users aria-hidden="true" className="size-4" />
          {signalBrief(question, phase)}
          <ChevronRight aria-hidden="true" className="size-4" />
        </p>
      </div>
    </article>
  );
}

import Link from "next/link";
import { ArrowRight, ChevronRight, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { categoryStyle, eventStyle, subcategoryShort, TONE_CLASS } from "@/lib/category-style";
import {
  categoryLabel,
  displayTitle,
  distanceLabel,
  formatPetShort,
  PHASE_LABEL,
  type Phase,
  type RadarQuestion,
  signalBrief,
} from "@/lib/radar";
import { cn } from "@/lib/utils";

/** Cierre en pocas palabras: «Cierra en 5 h» / «Cerró hace 2 d» según la fase. */
function closingText(phase: Phase, closesAt: number, now: number): string {
  if (phase === "open") return `Cierra en ${distanceLabel(now, closesAt)}`;
  if (phase === "cancelled") return "Cancelada";
  return `Cerró hace ${distanceLabel(closesAt, now)}`;
}

const ACTION: Record<Phase, string> = {
  open: "Hacer mi pick",
  awaiting_resolution: "Ver",
  resolved: "Ver prueba",
  invalid: "Ver",
  cancelled: "Ver",
};

/** Con menos de un día por delante, el plazo se marca. */
const URGENT = 24 * 3600;

/**
 * Tarjeta de pregunta (ADR-052): arriba el tema y el plazo, en el centro la pregunta sola y abajo
 * el estado con una acción clara. Toda la tarjeta es el enlace (el título lo estira); la acción
 * es visual. La etiqueta DEMO va siempre visible y antes del título.
 */
export function RadarCard({ question, phase, now }: { question: RadarQuestion; phase: Phase; now: number }) {
  const { spec } = question;
  const demo = spec.mode === "DEMO";
  const open = phase === "open";
  const { tone, icon: Icon } = eventStyle(spec.category, spec.subcategory);
  const topic = subcategoryShort(spec.subcategory) ?? categoryStyle(spec.category, categoryLabel(spec.category)).short;
  const urgent = open && spec.closesAt - now < URGENT;
  const outcome = !open && question.outcome ? question.outcome : null;

  return (
    <article className="group relative flex h-full flex-col gap-4 rounded-2xl border bg-card p-4 shadow-xs transition-[border-color,box-shadow] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:border-foreground/40 hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className={cn("inline-flex min-w-0 items-center gap-1.5 rounded-full py-1.5 pl-2.5 pr-3 text-xs font-semibold", TONE_CLASS[tone])}>
            <Icon aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{topic}</span>
          </span>
          {demo ? (
            <Badge variant="outline" className="rounded-full border-warning/40 bg-warning-soft font-semibold text-warning">
              DEMO
            </Badge>
          ) : null}
        </div>
        <time
          dateTime={new Date(spec.closesAt * 1000).toISOString()}
          title={formatPetShort(spec.closesAt)}
          className={cn("inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground", urgent && "font-semibold text-warning")}
        >
          <Clock aria-hidden="true" className="size-3.5" />
          {closingText(phase, spec.closesAt, now)}
        </time>
      </div>

      <h3 className="text-lg font-semibold leading-snug tracking-tight text-pretty">
        <Link href={`/q/${question.id}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
          {displayTitle(spec.title)}
          <span className="sr-only">. Abrir la pregunta</span>
        </Link>
      </h3>

      <div className="mt-auto flex items-center justify-between gap-3">
        <p className="min-w-0 text-[13px] leading-5 text-muted-foreground">
          {outcome ? (
            <span className="text-base font-bold text-foreground">{signalBrief(question, phase)}</span>
          ) : (
            <>
              {phase !== "open" ? <span className="font-semibold text-foreground">{PHASE_LABEL[phase]} · </span> : null}
              {signalBrief(question, phase)}
            </>
          )}
        </p>
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold",
            open ? "bg-primary text-primary-foreground" : "border bg-background",
          )}
        >
          {ACTION[phase]}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </article>
  );
}

/** Lectura corta de la fila: en una abierta, cuántos picks lleva; si no, el estado o el resultado. */
function rowBrief(question: RadarQuestion, phase: Phase): string {
  if (phase !== "open") return signalBrief(question, phase);
  const n = question.sealedMakers;
  if (n === null) return "Conteo pendiente";
  return n === 0 ? "Sin picks aún" : n === 1 ? "1 pick" : `${n} picks`;
}

/**
 * Fila de lista (ADR-057): icono del tema, la pregunta en dos líneas como máximo y una línea de
 * datos (tema, plazo, picks). Densa como una lista de app; toda la fila es el enlace.
 */
export function QuestionRow({ question, phase, now }: { question: RadarQuestion; phase: Phase; now: number }) {
  const { spec } = question;
  const demo = spec.mode === "DEMO";
  const open = phase === "open";
  const { tone, icon: Icon } = eventStyle(spec.category, spec.subcategory);
  const topic = subcategoryShort(spec.subcategory) ?? categoryStyle(spec.category, categoryLabel(spec.category)).short;
  const urgent = open && spec.closesAt - now < URGENT;

  return (
    <li>
      <Link href={`/q/${question.id}`} className="group flex min-h-16 items-center gap-3 px-3 py-3 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
        <span aria-hidden="true" className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", TONE_CLASS[tone])}>
          <Icon className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="line-clamp-2 text-sm font-semibold leading-snug">{displayTitle(spec.title)}</span>
          <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            {demo ? <span className="rounded border border-warning/40 bg-warning-soft px-1 font-semibold text-warning">DEMO</span> : null}
            <span>{topic}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={new Date(spec.closesAt * 1000).toISOString()} className={cn(urgent && "font-semibold text-warning")}>
              {closingText(phase, spec.closesAt, now)}
            </time>
            <span aria-hidden="true">·</span>
            <span className={cn(!open && question.outcome && "font-semibold text-foreground")}>{rowBrief(question, phase)}</span>
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}

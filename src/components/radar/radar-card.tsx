import { ArrowUpRight, Clock, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  categoryLabel,
  countryName,
  distanceLabel,
  formatPetShort,
  PHASE_LABEL,
  type Phase,
  type RadarQuestion,
  signalBrief,
} from "@/lib/radar";
import { explorerTxUrl } from "@/lib/stellar/deployment";

/** Cierre en una línea: «Cierra en 5 h» / «Cerró hace 2 d» según la fase. */
function closingText(phase: Phase, closesAt: number, now: number): string {
  if (phase === "open") return `Cierra en ${distanceLabel(now, closesAt)}`;
  if (phase === "cancelled") return "Cancelada";
  return `Cerró hace ${distanceLabel(closesAt, now)}`;
}

/**
 * Tarjeta del Radar pensada para móvil: etiqueta, pregunta, cierre y señal.
 * La etiqueta DEMO va siempre visible y antes del título.
 */
export function RadarCard({ question, phase, now }: { question: RadarQuestion; phase: Phase; now: number }) {
  const { spec } = question;
  const demo = spec.mode === "DEMO";
  const titleId = `q-${question.id}`;
  const closesIso = new Date(spec.closesAt * 1000).toISOString();

  return (
    <Card role="article" aria-labelledby={titleId} className="gap-4 rounded-3xl p-5 shadow-none">
      <div className="flex items-center gap-2">
        {demo ? (
          <Badge variant="outline" className="border-warning/40 bg-warning-soft font-semibold text-warning">
            DEMO
          </Badge>
        ) : (
          <Badge variant="secondary" className="font-semibold">LIVE</Badge>
        )}
        {phase !== "open" ? <Badge variant="outline">{PHASE_LABEL[phase]}</Badge> : null}
        <span className="min-w-0 truncate text-xs text-muted-foreground">
          {categoryLabel(spec.category)} · {countryName(spec.country)}
        </span>
      </div>

      <h3 id={titleId} className="text-xl font-semibold leading-snug">
        {spec.title}
      </h3>

      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted-foreground">
        <Clock aria-hidden="true" className="size-3.5" />
        <span className="font-medium text-foreground">{closingText(phase, spec.closesAt, now)}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={closesIso} className="font-mono text-xs">
          {formatPetShort(spec.closesAt)}
        </time>
      </p>

      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
          <Users aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">{signalBrief(question, phase)}</span>
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <span className="hidden shrink-0 font-mono text-xs sm:inline">{spec.source.name}</span>
        </p>
        {question.createdTx ? (
          <Button asChild size="sm" className="shrink-0 rounded-full pl-4 pr-2 font-semibold">
            <a href={explorerTxUrl(question.createdTx)} target="_blank" rel="noopener noreferrer">
              Prueba
              <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-primary-foreground/10">
                <ArrowUpRight className="size-4" />
              </span>
              <span className="sr-only"> on-chain de esta pregunta (se abre en el explorador de Stellar testnet)</span>
            </a>
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

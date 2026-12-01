import { ExternalLink } from "lucide-react";

import { shortAddress } from "@/lib/question-view";
import type { ForecastList } from "@/server/question-detail";

import { SectionRule } from "./stat-grid";

const TIME = new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const when = (unix: number) => `${TIME.format(new Date(unix * 1000)).replace(/\./g, "")} PET`;

/**
 * Tesis de la pregunta. Antes del cierre solo se ven compromisos (quién, versión, hora,
 * tx): ni probabilidad ni contenido; después, la tesis completa de las reveladas.
 */
export function SealedList({ forecasts }: { forecasts: ForecastList }) {
  const n = forecasts.items.length;
  return (
    <section aria-labelledby="tesis" className="flex flex-col gap-3">
      <SectionRule id="tesis" title={forecasts.revealed ? "Tesis reveladas" : "Tesis selladas"} count={String(n).padStart(2, "0")} />
      {n === 0 ? (
        <p className="border border-dashed p-4 text-sm text-muted-foreground">Todavía no hay tesis selladas en la cadena.</p>
      ) : (
        <ul className="flex flex-col gap-px border bg-border">
          {forecasts.items.map((item) => (
            <li key={`${item.address}:${item.seq}`} className="flex flex-col gap-2 bg-background p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold">
                  {shortAddress(item.address)} <span className="font-normal text-muted-foreground">· v{item.seq}</span>
                </span>
                <a
                  href={item.explorer}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-link underline underline-offset-4"
                >
                  {when(item.ledgerTime)}
                  <ExternalLink aria-hidden="true" className="size-3" />
                  <span className="sr-only"> Ver la transacción en el explorador de Stellar testnet</span>
                </a>
              </div>
              {"thesis" in item ? (
                <div className="flex flex-col gap-1 text-sm">
                  <p>
                    <span className="font-heading text-lg font-bold">{(item.thesis.probabilityBps / 100).toFixed(1).replace(".", ",")} %</span>{" "}
                    <span className="text-xs uppercase tracking-wider text-muted-foreground">
                      {item.thesis.kind === "agent" ? "IA" : "humano"}
                    </span>
                  </p>
                  {item.thesis.factors.length > 0 ? (
                    <ul className="text-xs text-muted-foreground">
                      {item.thesis.factors.map((f) => (
                        <li key={f.label}>
                          {f.direction === "up" ? "↑" : "↓"} {f.label}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {item.thesis.changeMyMind ? <p className="text-xs text-muted-foreground">Cambiaría si: {item.thesis.changeMyMind}</p> : null}
                </div>
              ) : "status" in item ? (
                <p className="text-xs text-warning">Compromiso sin tesis revelada todavía</p>
              ) : (
                <p className="font-mono text-[11px] text-muted-foreground">compromiso {item.commitment.slice(0, 16)}…</p>
              )}
            </li>
          ))}
        </ul>
      )}
      {!forecasts.revealed ? (
        <p className="text-xs leading-5 text-muted-foreground">
          El contenido de cada tesis se mantiene sellado hasta el cierre; al cerrar se revela y se comprueba contra su compromiso en Stellar.
        </p>
      ) : null}
    </section>
  );
}

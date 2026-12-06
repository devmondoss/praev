import { ExternalLink } from "lucide-react";

import { PayButton } from "@/components/payments/pay-button";
import { shortAddress } from "@/lib/question-view";
import type { ForecastList } from "@/server/question-detail";

import { SectionRule } from "./stat-grid";

const TIME = new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const when = (unix: number) => `${TIME.format(new Date(unix * 1000)).replace(/\./g, "")} PET`;

/**
 * Pronósticos de la pregunta. Antes del cierre solo se ven compromisos (quién, versión, hora,
 * tx): ni probabilidad ni contenido; después, el pronóstico completo de los revelados.
 */
export function SealedList({ forecasts, questionId }: { forecasts: ForecastList; questionId: string }) {
  const n = forecasts.items.length;
  // Sin pronósticos todavía: una línea, para que el formulario sea lo único que pide atención (ADR-055).
  if (n === 0 && !forecasts.revealed) {
    return (
      <p className="border-t pt-4 text-sm leading-5 text-muted-foreground">
        Aún no hay pronósticos. Todos quedan ocultos hasta el cierre para que nadie copie a otra persona.
      </p>
    );
  }
  return (
    <section aria-labelledby="tesis" className="flex flex-col gap-3">
      <SectionRule id="tesis" title={forecasts.revealed ? "Pronósticos revelados" : "Pronósticos sellados"} count={String(n)} />
      {n === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Todavía no hay pronósticos registrados.</p>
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
                    <span className="font-mono text-lg font-bold">{(item.thesis.probabilityBps / 100).toFixed(1).replace(".", ",")} %</span>{" "}
                    <span className="text-xs text-muted-foreground">
                      {item.thesis.kind === "agent" ? "IA" : "Persona"}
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
                  {/* Solo personas y solo con el pronóstico ya revelado: se agradece un trabajo publicado, no un acierto. */}
                  {item.thesis.kind !== "agent" ? (
                    <details className="mt-1 rounded-lg border">
                      <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm font-semibold text-link">Agradecer a esta persona</summary>
                      <div className="border-t p-2">
                        <PayButton target={{ purpose: "tip", maker: item.address, questionId }} bare className="border-0 p-2" />
                      </div>
                    </details>
                  ) : null}
                </div>
              ) : "status" in item ? (
                <p className="text-xs text-warning">Pronóstico sellado, aún sin revelar</p>
              ) : (
                <p className="font-mono text-[11px] text-muted-foreground">compromiso {item.commitment.slice(0, 16)}…</p>
              )}
            </li>
          ))}
        </ul>
      )}
      {!forecasts.revealed ? (
        <p className="text-sm leading-5 text-muted-foreground">
          Los pronósticos quedan ocultos hasta el cierre para que nadie copie a otra persona. Después se pueden revisar y comprobar en Stellar.
        </p>
      ) : null}
    </section>
  );
}

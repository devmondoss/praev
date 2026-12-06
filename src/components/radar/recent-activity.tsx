import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { activityVerb, ago, type ActivityEvent } from "@/lib/activity";
import { shortAddress } from "@/lib/question-view";
import { explorerTxUrl } from "@/lib/stellar/deployment";

/**
 * Lo último que pasó en praev, sacado de lo ya indexado y con el enlace de cada transacción al
 * explorador. Sin eventos no se pinta nada: no se rellena con ejemplos.
 */
export function RecentActivity({ events, now }: { events: readonly ActivityEvent[]; now: number }) {
  if (events.length === 0) return null;
  return (
    <section aria-labelledby="actividad-reciente" className="flex flex-col gap-2">
      <h2 id="actividad-reciente" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Actividad reciente
      </h2>
      {/* En el teléfono, los dos últimos; en escritorio, en la columna lateral, todos (ADR-057). */}
      <ul className="flex flex-col divide-y rounded-2xl border bg-card [&>li:nth-child(n+3)]:hidden lg:[&>li:nth-child(n+3)]:flex">
        {events.map((event) => (
          <li key={event.txHash} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-col gap-0.5 text-[13px] leading-5">
              <p>
                <span className="font-mono font-semibold">{shortAddress(event.address)}</span> {activityVerb(event)}
                {event.mode === "DEMO" && !event.title?.startsWith("DEMO") ? <span className="ml-1.5 rounded border px-1 text-[11px] font-semibold">DEMO</span> : null}
              </p>
              {event.questionId && event.title ? (
                <Link href={`/q/${event.questionId}`} className="truncate text-link underline underline-offset-4">
                  {event.title}
                </Link>
              ) : null}
              <p className="text-xs text-muted-foreground">{ago(event.at, now)}</p>
            </div>
            <a
              href={explorerTxUrl(event.txHash)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Ver la transacción en el explorador"
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-link"
            >
              <ExternalLink aria-hidden="true" className="size-4" />
            </a>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">Pagos de prueba de monto fijo en testnet. Ninguno depende del resultado de una pregunta.</p>
    </section>
  );
}

import Link from "next/link";
import { ChevronRight, HandCoins, Target } from "lucide-react";

import { MARKET_SIDES, PICK_FLOW } from "@/lib/market";
import { cn } from "@/lib/utils";

const ICON = { hacer: Target, pedir: HandCoins } as const;

/**
 * Acciones rápidas del mercado (ADR-057): dos botones grandes lado a lado, como en una app, y el
 * recorrido de un pick en una sola fila. No depende de la base de datos.
 */
export function MarketDoors() {
  return (
    <section aria-labelledby="mercado" className="flex flex-col gap-2">
      <h2 id="mercado" className="sr-only">
        Qué puedes hacer en praev
      </h2>
      <div className="grid grid-cols-2 gap-2">
        {MARKET_SIDES.map((side) => {
          const Icon = ICON[side.id];
          const primary = side.id === "hacer";
          return (
            <Link
              key={side.id}
              href={side.href}
              className={cn(
                "group flex min-h-24 flex-col justify-between gap-2 rounded-2xl border p-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                primary ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
              )}
            >
              <span className="flex items-center justify-between">
                <Icon aria-hidden="true" className="size-5" />
                <ChevronRight aria-hidden="true" className="size-4 opacity-70 transition-transform group-hover:translate-x-0.5" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-base font-bold leading-tight">{side.title}</span>
                <span className={cn("text-xs leading-4", primary ? "opacity-85" : "text-muted-foreground")}>{side.sub}</span>
              </span>
            </Link>
          );
        })}
      </div>
      <ol aria-label="Cómo circula un pick" className="flex items-center justify-between gap-1 px-1 text-xs text-muted-foreground sm:justify-start sm:gap-6">
        {PICK_FLOW.map((step, i) => (
          <li key={step} className="flex items-center gap-1">
            <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full bg-muted font-mono text-[11px] font-semibold text-foreground">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </section>
  );
}

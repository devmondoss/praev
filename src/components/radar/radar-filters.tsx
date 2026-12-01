import Link from "next/link";
import { CircleCheck, CircleDot, Hourglass, type LucideIcon } from "lucide-react";

import { radarHref, type RadarFilters as Filters, type RadarState } from "@/lib/radar";
import { cn } from "@/lib/utils";

import { RadarModeSheet } from "./radar-mode-sheet";

const STATES: readonly { value: RadarState; label: string; icon: LucideIcon }[] = [
  { value: "open", label: "Abiertas", icon: CircleDot },
  { value: "closed", label: "Por resolver", icon: Hourglass },
  { value: "resolved", label: "Resueltas", icon: CircleCheck },
];

const TILE =
  "flex min-h-[88px] w-full flex-col items-center justify-center gap-2 rounded-2xl px-1 text-center text-[13px] font-medium leading-tight transition-colors";

/**
 * Cuatro mosaicos de acción: tres estados (enlaces, funcionan sin JavaScript y
 * se comparten) y el modo, que abre una hoja. La categoría vive en sus mosaicos.
 */
export function RadarFilters({ filters }: { filters: Filters }) {
  return (
    <nav aria-label="Filtros del Radar">
      <ul className="grid grid-cols-4 gap-2 md:gap-3">
        {STATES.map(({ value, label, icon: Icon }) => {
          const current = filters.state === value;
          return (
            <li key={value}>
              <Link
                href={radarHref({ ...filters, state: value })}
                aria-current={current ? "true" : undefined}
                className={cn(TILE, current ? "bg-primary font-semibold text-primary-foreground" : "bg-muted text-foreground hover:bg-accent")}
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </Link>
            </li>
          );
        })}
        <li>
          <RadarModeSheet filters={filters} className={TILE} />
        </li>
      </ul>
    </nav>
  );
}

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

/** Celda de la cuadrícula: los bordes los dibuja el contenedor (gap-px sobre bg-border). */
export const CELL =
  "flex h-20 w-full flex-col items-center justify-center gap-1.5 px-1 text-center text-[10px] font-semibold uppercase leading-tight tracking-wider transition-colors";

/**
 * Cuatro celdas con bordes compartidos: tres estados (enlaces: funcionan sin
 * JavaScript y se comparten) y el modo, que abre una hoja. La categoría vive en
 * su propia cuadrícula.
 */
export function RadarFilters({ filters }: { filters: Filters }) {
  return (
    <nav aria-label="Filtros del Radar">
      <ul className="grid grid-cols-4 gap-px border bg-border">
        {STATES.map(({ value, label, icon: Icon }) => {
          const current = filters.state === value;
          return (
            <li key={value} className="bg-background">
              <Link
                href={radarHref({ ...filters, state: value })}
                aria-current={current ? "true" : undefined}
                className={cn(CELL, current ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted")}
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </Link>
            </li>
          );
        })}
        <li className="bg-background">
          <RadarModeSheet filters={filters} className={CELL} />
        </li>
      </ul>
    </nav>
  );
}

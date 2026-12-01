import Link from "next/link";

import { CATEGORIES, type CategoryId, isCategoryEnabled } from "@/domain/questions/categories";
import { radarHref, type RadarFilters as Filters, type RadarState } from "@/lib/radar";
import { cn } from "@/lib/utils";

import { RadarFilterSheet } from "./radar-filter-sheet";

const STATES: readonly (readonly [RadarState, string])[] = [
  ["open", "Abiertas"],
  ["closed", "Por resolver"],
  ["resolved", "Resueltas"],
];

/**
 * Estado como control segmentado (enlaces: funcionan sin JavaScript y se
 * comparten); modo y categoría quedan en la hoja de filtros.
 */
export function RadarFilters({ filters }: { filters: Filters }) {
  const categories = (Object.keys(CATEGORIES) as CategoryId[])
    .filter(isCategoryEnabled)
    .map((id) => [id, CATEGORIES[id].label] as const);

  return (
    <div className="flex items-center gap-2">
      <nav aria-label="Estado de las preguntas" className="min-w-0 flex-1">
        <ul className="grid grid-cols-3 rounded-full bg-muted p-1">
          {STATES.map(([value, label]) => {
            const current = filters.state === value;
            return (
              <li key={value}>
                <Link
                  href={radarHref({ ...filters, state: value })}
                  aria-current={current ? "true" : undefined}
                  className={cn(
                    "flex h-10 items-center justify-center rounded-full px-2 text-sm font-medium transition-colors",
                    current ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <RadarFilterSheet filters={filters} categories={categories} />
    </div>
  );
}

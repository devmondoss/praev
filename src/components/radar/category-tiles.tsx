import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { CATEGORIES, type CategoryId, isCategoryEnabled } from "@/domain/questions/categories";
import { radarHref, type RadarFilters } from "@/lib/radar";
import { cn } from "@/lib/utils";

/** Una celda por categoría habilitada; tocar la activa vuelve a «todas». */
export function CategoryTiles({ filters, counts }: { filters: RadarFilters; counts: Map<string, number> }) {
  const categories = (Object.keys(CATEGORIES) as CategoryId[]).filter(isCategoryEnabled);
  return (
    <nav aria-label="Categorías">
      <ul className="grid grid-cols-2 gap-px border bg-border">
        {categories.map((id) => {
          const current = filters.category === id;
          const n = counts.get(id) ?? 0;
          return (
            <li key={id} className="bg-background">
              <Link
                href={radarHref({ ...filters, category: current ? "all" : id })}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "relative flex h-32 flex-col justify-end gap-1 p-3 transition-colors",
                  current ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                )}
              >
                <ArrowUpRight aria-hidden="true" className="absolute right-3 top-3 size-4" />
                <span className="text-base font-bold leading-tight">{CATEGORIES[id].label}</span>
                <span className={cn("text-[11px] uppercase tracking-wider", current ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  {n === 1 ? "1 pregunta" : `${n} preguntas`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

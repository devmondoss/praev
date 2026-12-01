import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { CATEGORIES, type CategoryId, isCategoryEnabled } from "@/domain/questions/categories";
import { radarHref, type RadarFilters } from "@/lib/radar";
import { cn } from "@/lib/utils";

/** Un mosaico por categoría habilitada; tocar el activo vuelve a «todas». */
export function CategoryTiles({ filters, counts }: { filters: RadarFilters; counts: Map<string, number> }) {
  const categories = (Object.keys(CATEGORIES) as CategoryId[]).filter(isCategoryEnabled);
  return (
    <nav aria-label="Categorías">
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {categories.map((id) => {
          const current = filters.category === id;
          const n = counts.get(id) ?? 0;
          return (
            <li key={id}>
              <Link
                href={radarHref({ ...filters, category: current ? "all" : id })}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "relative flex min-h-36 flex-col justify-end gap-1 rounded-3xl p-4 transition-colors",
                  current ? "bg-primary text-primary-foreground" : "bg-card ring-1 ring-border hover:bg-muted",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute right-3 top-3 flex size-10 items-center justify-center rounded-full",
                    current ? "bg-primary-foreground/10" : "bg-muted",
                  )}
                >
                  <ArrowUpRight className="size-5" />
                </span>
                <span className="font-heading text-xl font-semibold leading-tight">{CATEGORIES[id].label}</span>
                <span className={cn("text-[13px]", current ? "text-primary-foreground/80" : "text-muted-foreground")}>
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

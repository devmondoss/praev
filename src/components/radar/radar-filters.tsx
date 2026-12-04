import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { CATEGORIES, type CategoryId, isCategoryEnabled } from "@/domain/questions/categories";
import { categoryStyle, TONE_CLASS } from "@/lib/category-style";
import { radarHref, type RadarFilters as Filters, type RadarState } from "@/lib/radar";
import { cn } from "@/lib/utils";

const STATES: readonly { value: RadarState; label: string }[] = [
  { value: "open", label: "Abiertas" },
  { value: "closed", label: "Por resolver" },
  { value: "resolved", label: "Resueltas" },
];


const CHIP =
  "inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-sm font-semibold transition-colors";

/**
 * Estado a la vista; el filtro por tema queda plegado hasta que haga falta.
 * Todo son enlaces: funcionan sin JavaScript y se pueden compartir. Tocar el tema
 * activo lo quita. LIVE/DEMO se mantienen separados y etiquetados en la lista.
 */
export function RadarFilters({ filters, counts }: { filters: Filters; counts: Map<string, number> }) {
  const categories = (Object.keys(CATEGORIES) as CategoryId[]).filter(isCategoryEnabled);
  const activeCategory = categories.find((id) => id === filters.category);
  const activeLabel = activeCategory
    ? categoryStyle(activeCategory, CATEGORIES[activeCategory].label).short
    : "Todas";
  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Estado de las preguntas">
        <ul className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
          {STATES.map(({ value, label }) => {
            const current = filters.state === value;
            return (
              <li key={value} className="bg-background">
                <Link
                  href={radarHref({ ...filters, state: value })}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center justify-center px-1 text-sm font-semibold transition-colors",
                    current ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label="Filtrar por tema">
        <details className="group rounded-xl border bg-card">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold">
            <span>Tema: {activeLabel}</span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <ul className="flex flex-wrap gap-2 border-t p-3">
            {categories.map((id) => {
              const current = filters.category === id;
              const { short, tone, icon: Icon } = categoryStyle(id, CATEGORIES[id].label);
              return (
                <li key={id}>
                  <Link
                    href={radarHref({ ...filters, category: current ? "all" : id })}
                    aria-current={current ? "page" : undefined}
                    className={cn(CHIP, current ? "border-foreground bg-background" : "border-transparent bg-muted", TONE_CLASS[tone])}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                    {short}
                    <span className="font-normal opacity-80">{counts.get(id) ?? 0}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>
      </nav>
    </div>
  );
}

import Link from "next/link";
import { ChevronDown, Search } from "lucide-react";

import { CATEGORIES, type CategoryId, isCategoryEnabled } from "@/domain/questions/categories";
import { categoryStyle, subcategoryShort, TONE_CLASS } from "@/lib/category-style";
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
 * Búsqueda por texto, estado visible y facetas plegadas. Los controles funcionan
 * sin JavaScript y conservan sus filtros en la URL compartible.
 */
export function RadarFilters({
  filters,
  counts,
  subcategoryCounts,
}: {
  filters: Filters;
  counts: Map<string, number>;
  subcategoryCounts: Map<string, number>;
}) {
  const categories = (Object.keys(CATEGORIES) as CategoryId[]).filter(isCategoryEnabled);
  const activeCategory = categories.find((id) => id === filters.category);
  const activeSubcategory = filters.subcategory;
  const activeLabel = activeCategory
    ? categoryStyle(activeCategory, CATEGORIES[activeCategory].label).short
    : "Todas";
  const activeEvent = activeSubcategory ? subcategoryShort(activeSubcategory) ?? activeSubcategory.replaceAll("_", " ") : null;
  const activeCategories = activeCategory ? CATEGORIES[activeCategory].subcategories : null;
  const events = activeCategory && activeCategories
    ? Object.keys(activeCategories).filter((id) => {
        const count = subcategoryCounts.get(`${activeCategory}:${id}`) ?? 0;
        return count > 0 || id === activeSubcategory;
      })
    : [];
  return (
    <div className="flex flex-col gap-3">
      <form action="/" method="get" role="search" className="flex flex-col gap-2">
        {filters.mode !== "all" ? <input type="hidden" name="modo" value={filters.mode} /> : null}
        {filters.state !== "open" ? <input type="hidden" name="estado" value={filters.state} /> : null}
        {filters.category !== "all" ? <input type="hidden" name="categoria" value={filters.category} /> : null}
        {activeSubcategory ? <input type="hidden" name="subcategoria" value={activeSubcategory} /> : null}
        <label htmlFor="radar-query" className="sr-only">Buscar preguntas y eventos</label>
        <div className="flex gap-2">
          <input
            id="radar-query"
            type="search"
            name="q"
            defaultValue={filters.query ?? ""}
            placeholder="Busca una pregunta o evento"
            className="min-h-11 min-w-0 flex-1 rounded-xl border bg-background px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border bg-card px-3 text-sm font-semibold hover:bg-muted"
          >
            <Search aria-hidden="true" className="size-4" />
            Buscar
          </button>
        </div>
        {filters.query ? (
          <Link href={radarHref({ ...filters, query: "" })} className="min-h-11 self-start py-3 text-sm font-medium underline underline-offset-4">
            Borrar búsqueda
          </Link>
        ) : null}
      </form>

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

      <nav aria-label="Filtrar por tema y evento">
        <details className="group rounded-xl border bg-card">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold">
            <span className="min-w-0 truncate">Tema: {activeLabel}{activeEvent ? ` · ${activeEvent}` : ""}</span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="flex flex-col gap-3 border-t p-3">
            <ul className="flex flex-wrap gap-2">
              {categories.map((id) => {
                const current = filters.category === id;
                const { short, tone, icon: Icon } = categoryStyle(id, CATEGORIES[id].label);
                return (
                  <li key={id}>
                    <Link
                      href={radarHref({ ...filters, category: current ? "all" : id, subcategory: "" })}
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
            {activeCategory && events.length > 0 ? (
              <div className="flex flex-col gap-2 border-t pt-3">
                <p className="text-xs font-semibold text-muted-foreground">Eventos en {activeLabel}</p>
                <ul className="flex flex-wrap gap-2">
                  {events.map((id) => {
                    const current = activeSubcategory === id;
                    return (
                      <li key={id}>
                        <Link
                          href={radarHref({ ...filters, subcategory: current ? "" : id })}
                          aria-current={current ? "page" : undefined}
                          className={cn(CHIP, current ? "border-foreground bg-background" : "border-transparent bg-muted")}
                        >
                          {subcategoryShort(id) ?? id.replaceAll("_", " ")}
                          <span className="font-normal text-muted-foreground">{subcategoryCounts.get(`${activeCategory}:${id}`) ?? 0}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>
        </details>
      </nav>
    </div>
  );
}

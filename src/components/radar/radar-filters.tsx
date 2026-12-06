import Link from "next/link";
import { Search, X } from "lucide-react";

import { CATEGORIES, type CategoryId, isCategoryEnabled } from "@/domain/questions/categories";
import { categoryStyle, subcategoryShort, TONE_CLASS } from "@/lib/category-style";
import { radarHref, type RadarFilters as Filters, type RadarState } from "@/lib/radar";
import { cn } from "@/lib/utils";

const STATES: readonly { value: RadarState; label: string }[] = [
  { value: "open", label: "Abiertas" },
  { value: "closed", label: "Por resolver" },
  { value: "resolved", label: "Resueltas" },
];


/** Fila horizontal que se desliza con el dedo y llega al borde de la pantalla, sin barra visible. */
const SCROLLER = "-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden";

const CHIP =
  "tap-44 inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-sm font-semibold transition-colors";

/**
 * Barra de filtros de app (ADR-057): búsqueda con el icono dentro, estado segmentado y temas como
 * chips deslizables. Los controles funcionan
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
  const activeCategories = activeCategory ? CATEGORIES[activeCategory].subcategories : null;
  const events = activeCategory && activeCategories
    ? Object.keys(activeCategories).filter((id) => {
        const count = subcategoryCounts.get(`${activeCategory}:${id}`) ?? 0;
        return count > 0 || id === activeSubcategory;
      })
    : [];
  return (
    <div className="flex flex-col gap-2">
      <form action="/" method="get" role="search" className="relative">
        {filters.mode !== "all" ? <input type="hidden" name="modo" value={filters.mode} /> : null}
        {filters.state !== "open" ? <input type="hidden" name="estado" value={filters.state} /> : null}
        {filters.category !== "all" ? <input type="hidden" name="categoria" value={filters.category} /> : null}
        {activeSubcategory ? <input type="hidden" name="subcategoria" value={activeSubcategory} /> : null}
        <label htmlFor="radar-query" className="sr-only">Buscar preguntas y eventos</label>
        <input
          id="radar-query"
          type="search"
          name="q"
          defaultValue={filters.query ?? ""}
          placeholder="Buscar pregunta o evento"
          className="h-11 w-full rounded-xl border bg-card pl-3 pr-12 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button type="submit" className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground">
          <Search aria-hidden="true" className="size-4" />
          <span className="sr-only">Buscar</span>
        </button>
      </form>
      {filters.query ? (
        <Link href={radarHref({ ...filters, query: "" })} className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-medium underline underline-offset-4">
          <X aria-hidden="true" className="size-3.5" /> Borrar «{filters.query}»
        </Link>
      ) : null}

      <nav aria-label="Estado de las preguntas">
        <ul className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
          {STATES.map(({ value, label }) => {
            const current = filters.state === value;
            return (
              <li key={value}>
                <Link
                  href={radarHref({ ...filters, state: value })}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "tap-44 flex h-9 items-center justify-center rounded-lg px-1 text-sm font-semibold transition-colors",
                    current ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Temas como chips en una fila que se desliza: sin desplegable, todo a un toque (ADR-057). */}
      <nav aria-label="Filtrar por tema y evento" className="flex flex-col gap-2">
        <ul className={SCROLLER}>
          <li>
            <Link
              href={radarHref({ ...filters, category: "all", subcategory: "" })}
              aria-current={!activeCategory ? "page" : undefined}
              className={cn(CHIP, !activeCategory ? "border-foreground bg-foreground text-background" : "bg-card")}
            >
              Todos
            </Link>
          </li>
          {categories.map((id) => {
            const current = filters.category === id;
            const { short, tone, icon: Icon } = categoryStyle(id, CATEGORIES[id].label);
            return (
              <li key={id}>
                <Link
                  href={radarHref({ ...filters, category: current ? "all" : id, subcategory: "" })}
                  aria-current={current ? "page" : undefined}
                  className={cn(CHIP, current ? "border-foreground" : "border-transparent", TONE_CLASS[tone])}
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
          <ul aria-label={`Eventos en ${activeLabel}`} className={SCROLLER}>
            {events.map((id) => {
              const current = activeSubcategory === id;
              return (
                <li key={id}>
                  <Link
                    href={radarHref({ ...filters, subcategory: current ? "" : id })}
                    aria-current={current ? "page" : undefined}
                    className={cn(CHIP, "h-9", current ? "border-foreground bg-background" : "border-transparent bg-muted")}
                  >
                    {subcategoryShort(id) ?? id.replaceAll("_", " ")}
                    <span className="font-normal text-muted-foreground">{subcategoryCounts.get(`${activeCategory}:${id}`) ?? 0}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
      </nav>
    </div>
  );
}

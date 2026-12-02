import Link from "next/link";

import { CATEGORIES, type CategoryId, isCategoryEnabled } from "@/domain/questions/categories";
import { categoryStyle, TONE_CLASS } from "@/lib/category-style";
import { radarHref, type RadarFilters as Filters, type RadarMode, type RadarState } from "@/lib/radar";
import { cn } from "@/lib/utils";

const STATES: readonly { value: RadarState; label: string }[] = [
  { value: "open", label: "Abiertas" },
  { value: "closed", label: "Por resolver" },
  { value: "resolved", label: "Resueltas" },
];

const MODES: readonly { value: Exclude<RadarMode, "all">; label: string; hint: string }[] = [
  { value: "LIVE", label: "LIVE", hint: "Datos oficiales reales" },
  { value: "DEMO", label: "DEMO", hint: "De práctica, sin valor en rankings" },
];

const CHIP =
  "inline-flex h-9 items-center gap-1.5 whitespace-nowrap border px-2.5 text-xs font-semibold transition-colors sm:px-3";

/**
 * Filtros en dos filas livianas: el estado como control segmentado y, debajo,
 * etiquetas de tema y modo. Todo son enlaces: funcionan sin JavaScript y se
 * pueden compartir. Tocar una etiqueta activa la quita.
 */
export function RadarFilters({ filters, counts }: { filters: Filters; counts: Map<string, number> }) {
  const categories = (Object.keys(CATEGORIES) as CategoryId[]).filter(isCategoryEnabled);
  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Estado de las preguntas">
        <ul className="grid grid-cols-3 gap-px border bg-border">
          {STATES.map(({ value, label }) => {
            const current = filters.state === value;
            return (
              <li key={value} className="bg-background">
                <Link
                  href={radarHref({ ...filters, state: value })}
                  aria-current={current ? "true" : undefined}
                  className={cn(
                    "flex h-10 items-center justify-center px-1 text-xs font-semibold uppercase tracking-wider transition-colors",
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

      <nav aria-label="Filtrar por tema y modo">
        <ul className="flex flex-wrap items-center gap-2">
          {categories.map((id) => {
            const current = filters.category === id;
            const { short, tone, icon: Icon } = categoryStyle(id, CATEGORIES[id].label);
            return (
              <li key={id}>
                <Link
                  href={radarHref({ ...filters, category: current ? "all" : id })}
                  aria-current={current ? "true" : undefined}
                  className={cn(CHIP, current ? "border-foreground" : "border-transparent", TONE_CLASS[tone])}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                  {short}
                  <span className="font-normal opacity-80">{counts.get(id) ?? 0}</span>
                </Link>
              </li>
            );
          })}
          <li aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
          {MODES.map(({ value, label, hint }) => {
            const current = filters.mode === value;
            return (
              <li key={value}>
                <Link
                  href={radarHref({ ...filters, mode: current ? "all" : value })}
                  aria-current={current ? "true" : undefined}
                  title={hint}
                  className={cn(
                    CHIP,
                    current ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {label}
                  <span className="sr-only"> · {hint}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

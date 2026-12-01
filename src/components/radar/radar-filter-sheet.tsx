"use client";

import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { activeFilterCount, radarHref, type RadarFilters } from "@/lib/radar";
import { cn } from "@/lib/utils";

const MODES = [
  ["all", "Todas"],
  ["LIVE", "LIVE"],
  ["DEMO", "DEMO"],
] as const;

function Chip({ href, current, onPick, children }: { href: string; current: boolean; onPick: () => void; children: string }) {
  return (
    <Link
      href={href}
      onClick={onPick}
      aria-current={current ? "true" : undefined}
      className={cn(
        "inline-flex h-11 items-center rounded-full border px-4 text-[15px] font-medium transition-colors",
        current ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted",
      )}
    >
      {children}
    </Link>
  );
}

/** Modo y categoría en una hoja inferior: la pantalla principal solo muestra el estado. */
export function RadarFilterSheet({
  filters,
  categories,
}: {
  filters: RadarFilters;
  categories: readonly (readonly [string, string])[];
}) {
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(filters);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="relative shrink-0 rounded-full">
          <SlidersHorizontal aria-hidden="true" />
          <span className="sr-only">Filtros{count > 0 ? `, ${count} activos` : ""}</span>
          {count > 0 ? (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground"
            >
              {count}
            </span>
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-3xl pb-[env(safe-area-inset-bottom)]">
        <SheetHeader className="p-5 pb-3">
          <SheetTitle className="text-xl font-bold">Filtros</SheetTitle>
          <SheetDescription className="sr-only">Filtra el Radar por modo y categoría.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-6 px-5 pb-6">
          <section aria-labelledby="f-modo" className="flex flex-col gap-3">
            <h3 id="f-modo" className="text-sm font-semibold text-muted-foreground">
              Modo
            </h3>
            <div className="flex flex-wrap gap-2">
              {MODES.map(([value, label]) => (
                <Chip key={value} href={radarHref({ ...filters, mode: value })} current={filters.mode === value} onPick={close}>
                  {label}
                </Chip>
              ))}
            </div>
          </section>
          <section aria-labelledby="f-cat" className="flex flex-col gap-3">
            <h3 id="f-cat" className="text-sm font-semibold text-muted-foreground">
              Categoría
            </h3>
            <div className="flex flex-wrap gap-2">
              <Chip href={radarHref({ ...filters, category: "all" })} current={filters.category === "all"} onPick={close}>
                Todas
              </Chip>
              {categories.map(([id, label]) => (
                <Chip
                  key={id}
                  href={radarHref({ ...filters, category: id as RadarFilters["category"] })}
                  current={filters.category === id}
                  onPick={close}
                >
                  {label}
                </Chip>
              ))}
            </div>
          </section>
          {count > 0 ? (
            <Button asChild variant="ghost" className="self-start">
              <Link href={radarHref({ mode: "all", state: filters.state, category: "all" })} onClick={close}>
                Limpiar filtros
              </Link>
            </Button>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

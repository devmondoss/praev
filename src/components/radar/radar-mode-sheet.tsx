"use client";

import Link from "next/link";
import { Check, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { radarHref, type RadarFilters, type RadarMode } from "@/lib/radar";
import { cn } from "@/lib/utils";

const MODES: readonly { value: RadarMode; label: string; hint: string }[] = [
  { value: "all", label: "Todas", hint: "LIVE y DEMO, con LIVE primero" },
  { value: "LIVE", label: "LIVE", hint: "Fuentes oficiales reales" },
  { value: "DEMO", label: "DEMO", hint: "Datos de prueba; no cuentan en rankings" },
];

/** Cuarto mosaico del Radar: abre una hoja inferior para elegir el modo. */
export function RadarModeSheet({ filters, className }: { filters: RadarFilters; className: string }) {
  const [open, setOpen] = useState(false);
  const active = filters.mode !== "all";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className={cn(
          className,
          active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
        )}
      >
        <SlidersHorizontal aria-hidden="true" className="size-5" />
        <span>{active ? filters.mode : "Modo"}</span>
      </SheetTrigger>
      <SheetContent side="bottom" className="inset-x-0 mx-auto w-full max-w-[430px] gap-0 border-x pb-[max(1rem,env(safe-area-inset-bottom))]">
        <SheetHeader className="p-5 pb-3">
          <SheetTitle className="text-lg font-bold uppercase tracking-wider">Modo</SheetTitle>
          <SheetDescription>Qué preguntas ver en el Radar.</SheetDescription>
        </SheetHeader>
        <ul className="flex flex-col gap-2 px-4 pb-2">
          {MODES.map(({ value, label, hint }) => {
            const current = filters.mode === value;
            return (
              <li key={value}>
                <Link
                  href={radarHref({ ...filters, mode: value })}
                  onClick={() => setOpen(false)}
                  aria-current={current ? "true" : undefined}
                  className={cn(
                    "flex min-h-14 items-center justify-between gap-3 border px-4 py-2",
                    current ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                  )}
                >
                  <span className="flex flex-col">
                    <span className="text-sm font-bold">{label}</span>
                    <span className={cn("text-xs", current ? "text-primary-foreground/80" : "text-muted-foreground")}>
                      {hint}
                    </span>
                  </span>
                  {current ? <Check aria-hidden="true" className="size-5 shrink-0" /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

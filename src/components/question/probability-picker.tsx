"use client";

import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { calibrationLine, probabilityBand } from "@/lib/probability";
import { bpsToPercent, percentToBps } from "@/lib/thesis-form";
import { cn } from "@/lib/utils";

const QUICK = [
  { value: 10, label: "Muy bajo" },
  { value: 25, label: "Bajo" },
  { value: 50, label: "50/50" },
  { value: 75, label: "Alto" },
  { value: 90, label: "Muy alto" },
] as const;

/**
 * Paso de probabilidad: un número grande, la frase que lo traduce, el deslizador NO↔SÍ y atajos
 * (ADR-055: sin la barra SÍ/NO aparte, que repetía lo mismo que el número y el deslizador). El texto es la fuente de verdad (`value`); `bps` es su lectura válida o `null`.
 */
export function ProbabilityPicker({
  id,
  value,
  bps,
  onChange,
}: {
  id: string;
  value: string;
  bps: number | null;
  onChange: (next: string) => void;
}) {
  const shown = bps ?? 5000;
    const band = probabilityBand(shown);
  const step = (delta: number) => onChange(bpsToPercent(Math.min(10_000, Math.max(0, shown + delta))));

  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="flex flex-col items-center gap-1">
        <Label htmlFor={id} className="sr-only">
          Probabilidad de SÍ (%)
        </Label>
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" size="icon" className="size-11 rounded-full" disabled={bps === null || shown <= 0} onClick={() => step(-100)}>
            <Minus aria-hidden="true" />
            <span className="sr-only">Bajar 1 punto</span>
          </Button>
          <div className="flex items-baseline gap-1">
            <Input
              id={id}
              inputMode="decimal"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              aria-invalid={bps === null}
              aria-describedby={`${id}-hint`}
              className="h-16 w-28 border-0 bg-transparent text-center text-5xl font-bold md:text-5xl tracking-tight shadow-none focus-visible:ring-2"
            />
            <span aria-hidden="true" className="text-3xl font-bold text-muted-foreground">
              %
            </span>
          </div>
          <Button type="button" variant="outline" size="icon" className="size-11 rounded-full" disabled={bps === null || shown >= 10_000} onClick={() => step(100)}>
            <Plus aria-hidden="true" />
            <span className="sr-only">Subir 1 punto</span>
          </Button>
        </div>
        <p className="text-sm" aria-live="polite">
          {bps === null ? (
            "Escribe un número de 0 a 100"
          ) : (
            <>
              <span className="font-semibold">{band.word}</span> <span className="text-muted-foreground">· de que sea SÍ</span>
            </>
          )}
        </p>
      </div>

      <Slider
        aria-label="Probabilidad de SÍ"
        min={0}
        max={1000}
        step={5}
        value={[shown / 10]}
        onValueChange={([v]) => onChange(bpsToPercent((v ?? 500) * 10))}
      />
      <div aria-hidden="true" className="-mt-2 flex justify-between text-xs font-semibold text-muted-foreground">
        <span>NO</span>
        <span>SÍ</span>
      </div>

      <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Valores rápidos">
        {QUICK.map((option) => {
          const active = percentToBps(value) === option.value * 100;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(String(option.value))}
              className={cn(
                "flex min-h-11 items-center justify-center rounded-lg border px-1 text-sm font-bold transition-colors",
                active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
              )}
            >
              {option.value}
              <span className="sr-only"> %, {option.label}</span>
            </button>
          );
        })}
      </div>

      <p id={`${id}-hint`} className={cn("text-xs leading-5", bps === null ? "text-destructive" : "text-muted-foreground")}>
        {bps === null ? "Escribe un porcentaje de 0 a 100 (un decimal como máximo)." : calibrationLine(shown)}
      </p>
    </div>
  );
}

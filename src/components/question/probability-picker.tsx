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
 * Paso de probabilidad: un número grande, una barra SÍ/NO que se mueve con él, una frase que lo
 * traduce y atajos. El texto es la fuente de verdad (`value`); `bps` es su lectura válida o `null`.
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
  const yes = shown / 100;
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
              className="h-16 w-28 border-0 bg-transparent text-center text-5xl font-bold tracking-tight shadow-none focus-visible:ring-2"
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
        <p className="text-sm font-semibold" aria-live="polite">
          {bps === null ? "Escribe un número de 0 a 100" : band.word}
        </p>
        <p className="text-xs text-muted-foreground">de que la respuesta sea SÍ</p>
      </div>

      <div aria-hidden="true" className="flex h-11 overflow-hidden rounded-xl border text-sm font-bold">
        <div
          className="flex items-center justify-start whitespace-nowrap bg-primary px-3 text-primary-foreground transition-[width] duration-200 motion-reduce:transition-none"
          style={{ width: `${yes}%` }}
        >
          {yes >= 28 ? `SÍ ${bpsToPercent(shown)} %` : ""}
        </div>
        <div className="flex flex-1 items-center justify-end whitespace-nowrap bg-muted px-3 text-foreground">{100 - yes >= 28 ? `NO ${bpsToPercent(10_000 - shown)} %` : ""}</div>
      </div>

      <Slider
        aria-label="Probabilidad de SÍ"
        min={0}
        max={1000}
        step={5}
        value={[shown / 10]}
        onValueChange={([v]) => onChange(bpsToPercent((v ?? 500) * 10))}
      />
      <div aria-hidden="true" className="-mt-2 flex justify-between text-[11px] text-muted-foreground">
        <span>0 % · no ocurrirá</span>
        <span>100 % · ocurrirá</span>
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
                "flex min-h-14 flex-col items-center justify-center rounded-lg border px-1 text-center leading-tight transition-colors",
                active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
              )}
            >
              <span className="text-sm font-bold">{option.value} %</span>
              <span className="text-[11px]">{option.label}</span>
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

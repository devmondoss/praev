import { Hint } from "@/components/ui/hint";
import type { GlossaryKey } from "@/lib/glossary";
import { cn } from "@/lib/utils";

/** Celdas de datos con bordes compartidos (contenedor `gap-px` sobre `bg-border`). `help` añade el «?» del glosario. */
export function StatGrid({ cells }: { cells: { label: string; value: string; hint?: string; strong?: boolean; help?: GlossaryKey }[] }) {
  return (
    <dl className={cn("grid gap-px border bg-border", cells.length === 2 ? "grid-cols-2" : cells.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3")}>
      {cells.map((cell) => (
        <div key={cell.label} className="flex flex-col gap-0.5 bg-background p-2.5">
          <dt className="flex items-center gap-0.5 text-xs font-medium text-muted-foreground">
            {cell.label}
            {cell.help ? <Hint term={cell.help} className="-my-1" /> : null}
          </dt>
          <dd className={cn("font-mono leading-tight", cell.strong ? "text-xl font-bold" : "text-base font-semibold")}>{cell.value}</dd>
          {cell.hint ? <dd className="text-[11px] leading-4 text-muted-foreground">{cell.hint}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

/**
 * Las mismas cifras en una sola línea, para cuando lo importante es pronosticar (pregunta abierta):
 * no empujan el formulario fuera de la pantalla y cada término conserva su «?» del glosario.
 */
export function FactLine({ facts }: { facts: { label: string; value: string; help?: GlossaryKey }[] }) {
  return (
    <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      {facts.map((fact) => (
        <div key={fact.label} className="flex items-center gap-1">
          <dt className="text-muted-foreground">{fact.label}</dt>
          <dd className="font-mono font-semibold">{fact.value}</dd>
          {fact.help ? <Hint term={fact.help} className="-my-1" /> : null}
        </div>
      ))}
    </dl>
  );
}

/** Encabezado de sección legible, sin adornos que parezcan controles. */
export function SectionRule({ id, title, count }: { id: string; title: string; count?: string }) {
  return (
    <h2 id={id} className="flex scroll-mt-20 items-center gap-3 text-base font-semibold">
      {title}
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
      {count ? <span className="font-normal text-muted-foreground">{count}</span> : null}
    </h2>
  );
}

import { cn } from "@/lib/utils";

/** Celdas de datos con bordes compartidos (contenedor `gap-px` sobre `bg-border`). */
export function StatGrid({ cells }: { cells: { label: string; value: string; hint?: string; strong?: boolean }[] }) {
  return (
    <dl className={cn("grid gap-px border bg-border", cells.length === 2 ? "grid-cols-2" : "grid-cols-3")}>
      {cells.map((cell) => (
        <div key={cell.label} className="flex flex-col gap-1 bg-background p-3">
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{cell.label}</dt>
          <dd className={cn("font-heading leading-tight", cell.strong ? "text-xl font-bold" : "text-base font-semibold")}>{cell.value}</dd>
          {cell.hint ? <dd className="text-[11px] leading-4 text-muted-foreground">{cell.hint}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

/** Título de sección con la regla `// TÍTULO ───── 01`. */
export function SectionRule({ id, title, count }: { id: string; title: string; count?: string }) {
  return (
    <h2 id={id} className="flex scroll-mt-20 items-center gap-3 text-xs font-bold uppercase tracking-widest">
      <span aria-hidden="true" className="text-link">
        {"//"}
      </span>
      {title}
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
      {count ? <span className="font-normal text-muted-foreground">{count}</span> : null}
    </h2>
  );
}

import { distanceLabel } from "@/lib/radar";

/** Cifra grande y real: cuántas preguntas hay abiertas y cuándo cierra la próxima. */
export function RadarHero({ open, nextClosesAt, now }: { open: number; nextClosesAt: number | null; now: number }) {
  return (
    <section aria-labelledby="radar-titulo" className="flex flex-col gap-2">
      <h1 id="radar-titulo" className="text-xs uppercase tracking-widest text-muted-foreground">
        <span aria-hidden="true" className="text-link">
          &gt;{" "}
        </span>
        Preguntas abiertas
      </h1>
      <div className="flex items-end gap-3">
        <p className="text-7xl font-bold leading-[0.85] tracking-tighter">{String(open).padStart(2, "0")}</p>
        <p className="border bg-muted px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {nextClosesAt !== null ? `Próxima cierra en ${distanceLabel(now, nextClosesAt)}` : "Ninguna abierta ahora"}
        </p>
      </div>
    </section>
  );
}

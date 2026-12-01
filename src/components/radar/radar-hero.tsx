import { distanceLabel } from "@/lib/radar";

/** Cifra grande y real: cuántas preguntas hay abiertas y cuándo cierra la próxima. */
export function RadarHero({ open, nextClosesAt, now }: { open: number; nextClosesAt: number | null; now: number }) {
  return (
    <section aria-labelledby="radar-titulo" className="flex flex-col gap-1">
      <h1 id="radar-titulo" className="sr-only">
        Radar
      </h1>
      <p className="text-sm text-muted-foreground">Preguntas abiertas</p>
      <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
        <p className="font-heading text-6xl font-bold leading-none tracking-tight md:text-7xl">{open}</p>
        {nextClosesAt !== null ? (
          <p className="mb-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
            Próxima cierra en {distanceLabel(now, nextClosesAt)}
          </p>
        ) : (
          <p className="mb-1 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            Ninguna abierta ahora
          </p>
        )}
      </div>
    </section>
  );
}

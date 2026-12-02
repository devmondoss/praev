import { distanceLabel } from "@/lib/radar";

/** Título del Radar con una sola línea de contexto real: cuántas hay abiertas y cuándo cierra la próxima. */
export function RadarSummary({ open, nextClosesAt, now }: { open: number; nextClosesAt: number | null; now: number }) {
  const count = open === 1 ? "1 pregunta abierta" : `${open} preguntas abiertas`;
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl font-bold leading-tight">Radar</h1>
      <p className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{count}</span>
        {nextClosesAt !== null ? ` · la próxima cierra en ${distanceLabel(now, nextClosesAt)}` : " · ninguna abierta ahora"}
      </p>
    </header>
  );
}

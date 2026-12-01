import { formatScaled } from "@/lib/question-view";
import { plot, type QuestionSeries } from "@/lib/series";

import { SectionRule } from "./stat-grid";

/**
 * Serie oficial reciente con la línea del umbral. Gráfico SVG sin decoración y con la tabla
 * equivalente expandible (accesible sin ver el dibujo). Muestra solo datos ya publicados por la fuente.
 */
export function SeriesChart({ series }: { series: QuestionSeries }) {
  const g = plot(series);
  const last = series.points.at(-1)!;
  const first = series.points[0]!;
  const summary = `${series.title}: de ${first.label} a ${last.label}, último valor ${formatScaled(last.value, series.scale)} ${series.unit}; umbral ${formatScaled(series.threshold, series.scale)} ${series.unit}.`;
  return (
    <section aria-labelledby="serie" className="flex flex-col gap-3">
      <SectionRule id="serie" title="Serie de la fuente" />
      <p className="text-xs text-muted-foreground">{series.title}</p>
      <svg role="img" aria-label={summary} viewBox={`0 0 ${g.width} ${g.height}`} className="h-auto w-full border bg-background text-foreground">
        <line x1="8" x2={g.width - 8} y1={g.thresholdY} y2={g.thresholdY} stroke="currentColor" strokeDasharray="4 3" className="text-link" strokeWidth="1.5" />
        {series.kind === "bars" ? (
          g.points.map((p) => (
            <rect key={p.label} x={p.x - g.barWidth / 2} y={p.y} width={g.barWidth} height={Math.max(0, g.baseY - p.y)} fill="currentColor" className="text-muted-foreground" />
          ))
        ) : (
          <>
            <path d={g.path} fill="none" stroke="currentColor" strokeWidth="2" />
            {g.points.map((p) => (
              <circle key={p.label} cx={p.x} cy={p.y} r="2.5" fill="currentColor" />
            ))}
          </>
        )}
        <text x="8" y={g.height - 4} fontSize="9" fill="currentColor" className="text-muted-foreground">
          {first.label}
        </text>
        <text x={g.width - 8} y={g.height - 4} fontSize="9" textAnchor="end" fill="currentColor" className="text-muted-foreground">
          {last.label}
        </text>
      </svg>
      <p className="text-xs leading-5 text-muted-foreground">
        <span className="font-semibold text-link">- - -</span> umbral {formatScaled(series.threshold, series.scale)} {series.unit}. Último dato publicado: {formatScaled(last.value, series.scale)} {series.unit} ({last.label}).
      </p>
      <details className="border bg-background p-3 text-xs">
        <summary className="cursor-pointer font-semibold uppercase tracking-wider">Ver como tabla</summary>
        <table className="mt-3 w-full text-left">
          <caption className="sr-only">{summary}</caption>
          <thead>
            <tr>
              <th scope="col" className="pb-1">Fecha</th>
              <th scope="col" className="pb-1 text-right">{series.unit}</th>
            </tr>
          </thead>
          <tbody>
            {series.points.map((p) => (
              <tr key={p.label}>
                <td className="py-0.5">{p.label}</td>
                <td className="py-0.5 text-right">{formatScaled(p.value, series.scale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

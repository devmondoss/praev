import { Suspense } from "react";
import Link from "next/link";

import { ArrowRight, ChevronDown, SearchX } from "lucide-react";

import { Welcome } from "@/components/guide/welcome";
import { RadarCard } from "@/components/radar/radar-card";
import { RadarFilters } from "@/components/radar/radar-filters";
import { Skeleton } from "@/components/ui/skeleton";
import {
  countByCategory,
  countBySubcategory,
  featuredQuestions,
  parseRadarFilters,
  phaseOf,
  type RadarQuestion,
  selectRadar,
} from "@/lib/radar";
import { DatabaseNotConfiguredError, getDb } from "@/server/db/client";
import { postgresDb } from "@/server/db/sql";
import { requestNow } from "@/server/clock";
import { RecentActivity } from "@/components/radar/recent-activity";
import type { ActivityEvent } from "@/lib/activity";
import { loadActivity } from "@/server/activity";
import { loadRadar } from "@/server/radar";

export default function RadarPage({ searchParams }: PageProps<"/">) {
  return (
    <>
      {/* Fuera del Suspense y sin datos: la explicación se ve al instante, aunque el Radar tarde o falle. */}
      <Welcome />
      <Suspense fallback={<RadarSkeleton />}>
        <RadarResults searchParams={searchParams} />
      </Suspense>
    </>
  );
}

type LoadResult = { ok: true; questions: RadarQuestion[] } | { ok: false; message: string };

async function load(): Promise<LoadResult> {
  try {
    return { ok: true, questions: await loadRadar(postgresDb(getDb())) };
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return { ok: false, message: "El Radar no tiene base de datos configurada en este entorno." };
    }
    console.error("radar: no se pudo leer la base", error instanceof Error ? error.message : error);
    return { ok: false, message: "No se pudo leer el Radar en este momento. Vuelve a intentarlo en un minuto." };
  }
}

/** La actividad es un extra: si falla, el Radar sigue sin ella. */
async function loadRecentActivity(): Promise<ActivityEvent[]> {
  try {
    return await loadActivity(postgresDb(getDb()));
  } catch {
    return [];
  }
}

async function RadarResults({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  // Hora y datos por petición: el estado abierta/cerrada depende del momento.
  const now = await requestNow();
  const filters = parseRadarFilters(await searchParams);
  const [result, activity] = await Promise.all([load(), loadRecentActivity()]);

  if (!result.ok) {
    return (
      <>
        <h2 className="text-lg font-bold">Radar de preguntas</h2>
        <RadarFilters filters={filters} counts={new Map()} subcategoryCounts={new Map()} />
        <Notice title="Radar no disponible" body={result.message} />
      </>
    );
  }

  // Los conteos de los mosaicos siguen estado y modo, no la categoría elegida.
  const facets = selectRadar(result.questions, { mode: filters.mode, state: filters.state, category: "all" }, now);
  const categoryCounts = countByCategory(facets);
  const subcategoryCounts = countBySubcategory(facets);
  const selected = selectRadar(result.questions, filters, now);
  const defaultView = filters.state === "open" && filters.mode !== "DEMO" && filters.category === "all" && !filters.subcategory && !filters.query;
  const featured = defaultView ? featuredQuestions(selected, now) : [];
  const featuredIds = new Set(featured.map((q) => q.id));
  const live = selected.filter((q) => q.spec.mode === "LIVE" && !featuredIds.has(q.id));
  const demo = selected.filter((q) => q.spec.mode === "DEMO");
  const resolved = result.questions.filter((q) => q.status === "RESOLVED");
  const resolvedExample =
    resolved.find((q) => q.spec.mode === "DEMO" && (q.sealedMakers ?? 0) > 0) ??
    resolved.find((q) => q.spec.mode === "LIVE") ??
    resolved[0] ??
    null;
  // La comprobación enseña un resultado real (LIVE) siempre que exista; el caso de arriba puede ser DEMO por tener pronósticos.
  const verifyExample = resolved.find((q) => q.spec.mode === "LIVE") ?? resolvedExample;

  return (
    <>
      {/* Destacadas primero: lo que un recién llegado debería ver antes de buscar o filtrar. */}
      <div id="preguntas" className="flex scroll-mt-20 flex-col gap-6">
        {featured.length > 0 ? <Section id="radar-destacadas" title="Destacadas" questions={featured} now={now} /> : null}
        {defaultView && resolvedExample ? (
          <p id="caso-resuelto" className="flex flex-wrap gap-x-5 text-sm font-semibold">
            <Link href={`/q/${resolvedExample.id}`} className="inline-flex min-h-11 items-center gap-1.5 text-link underline underline-offset-4">
              Ver un caso resuelto{resolvedExample.spec.mode === "DEMO" ? " (DEMO)" : ""}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
            <Link href={`/verify/${verifyExample?.id ?? resolvedExample.id}`} className="inline-flex min-h-11 items-center gap-1.5 text-link underline underline-offset-4">
              Comprobar un resultado
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </p>
        ) : null}
        {defaultView ? <RecentActivity events={activity} now={now} /> : null}
        <RadarFilters filters={filters} counts={categoryCounts} subcategoryCounts={subcategoryCounts} />
        {selected.length === 0 ? (
          <Notice
            title={result.questions.length === 0 ? "No hay preguntas publicadas todavía" : "Ninguna pregunta coincide con estos filtros"}
            body={
              result.questions.length === 0
                ? "Las primeras preguntas LIVE llegan pronto."
                : filters.query
                  ? "Prueba otra palabra o quita un filtro."
                  : "Prueba con otro estado o quita una etiqueta."
            }
          />
        ) : null}
      </div>
      {live.length > 0 ? <Section id="radar-live" title={featured.length > 0 ? "Más preguntas LIVE" : "Preguntas LIVE"} questions={live} now={now} /> : null}
      {demo.length > 0 ? (
        live.length === 0 || filters.mode === "DEMO" ? (
          <Section id="radar-demo" title="Ejemplos DEMO" note={DEMO_NOTE} questions={demo} now={now} />
        ) : (
          // Con preguntas LIVE a la vista, los ejemplos DEMO quedan recogidos: siguen a un toque y con su etiqueta.
          <details className="group rounded-xl border bg-card">
            <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 text-sm font-semibold text-foreground">
              <span>Ver ejemplos DEMO · {demo.length}</span>
              <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="flex flex-col gap-3 border-t p-4">
              <p className="text-xs text-muted-foreground">{DEMO_NOTE}</p>
              <CardGrid questions={demo} now={now} />
            </div>
          </details>
        )
      ) : null}
    </>
  );
}

const DEMO_NOTE = "Datos de prueba: sirven para ver el ciclo completo y no cuentan en rankings reales.";
/** Tarjetas a la vista antes de «Ver N más»: la lista corta evita el scroll largo. */
const VISIBLE = 3;

function CardGrid({ questions, now }: { questions: RadarQuestion[]; now: number }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {questions.map((q) => (
        <RadarCard key={q.id} question={q} phase={phaseOf(q, now)} now={now} />
      ))}
    </div>
  );
}

function Section({
  id,
  title,
  note,
  questions,
  now,
}: {
  id: string;
  title: string;
  note?: string;
  questions: RadarQuestion[];
  now: number;
}) {
  const shown = questions.slice(0, VISIBLE);
  const rest = questions.slice(VISIBLE);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div>
        <h2 id={id} className="flex items-center gap-3 text-lg font-semibold">
          {title}
          <span aria-hidden="true" className="h-px flex-1 bg-border" />
          <span className="text-sm font-normal text-muted-foreground">{questions.length}</span>
        </h2>
        {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
      </div>
      <CardGrid questions={shown} now={now} />
      {rest.length > 0 ? (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-2 rounded-xl border text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
            <span className="group-open:hidden">Ver {rest.length} más</span>
            <span className="hidden group-open:inline">Mostrar menos</span>
            <ChevronDown aria-hidden="true" className="size-4" />
          </summary>
          <CardGrid questions={rest} now={now} />
        </details>
      ) : null}
    </section>
  );
}

function RadarSkeleton() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <span className="sr-only">Cargando preguntas…</span>
      <Skeleton className="h-14 w-48" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-36 w-full" />
    </div>
  );
}

function Notice({ title, body }: { title: string; body?: string }) {
  return (
    <section
      aria-live="polite"
      className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-10 text-center"
    >
      <SearchX aria-hidden="true" className="size-6 text-muted-foreground" />
      <h2 className="text-base font-semibold">{title}</h2>
      {body ? <p className="max-w-sm text-sm leading-6 text-muted-foreground">{body}</p> : null}
    </section>
  );
}

import { Suspense } from "react";

import { cn } from "@/lib/utils";
import Link from "next/link";

import { ChevronDown, ChevronRight, CircleCheck, SearchX, ShieldCheck } from "lucide-react";

import { Welcome } from "@/components/guide/welcome";
import { MarketDoors } from "@/components/radar/market-doors";
import { QuestionRow, RadarCard } from "@/components/radar/radar-card";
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
      <MarketDoors />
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

  const proofLinks =
    defaultView && resolvedExample ? (
      <section aria-labelledby="comprobar" className="flex flex-col rounded-2xl border bg-card p-1">
        <h2 id="comprobar" className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          ¿Funciona de verdad?
        </h2>
        <AsideLink href={`/q/${resolvedExample.id}`} icon={CircleCheck}>
          Ver un caso resuelto{resolvedExample.spec.mode === "DEMO" ? " (DEMO)" : ""}
        </AsideLink>
        <AsideLink href={`/verify/${verifyExample?.id ?? resolvedExample.id}`} icon={ShieldCheck}>
          Comprobar un resultado
        </AsideLink>
      </section>
    ) : null;

  return (
    // Una columna en el teléfono; desde `lg`, la lista y a la derecha la prueba y la actividad (ADR-057).
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
      <div className="flex min-w-0 flex-col gap-6">
        {featured.length > 0 ? <Carousel id="radar-destacadas" title="Destacadas" questions={featured} now={now} /> : null}

        <section id="preguntas" aria-labelledby="todas" className="flex scroll-mt-20 flex-col gap-3">
          <ListHeader id="todas" title={filters.mode === "DEMO" ? "Ejemplos DEMO" : "Preguntas"} count={live.length} />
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
          {live.length > 0 ? <RowList questions={live} now={now} /> : null}
          {demo.length > 0 ? (
            live.length === 0 || filters.mode === "DEMO" ? (
              <>
                <p className="text-xs text-muted-foreground">{DEMO_NOTE}</p>
                <RowList questions={demo} now={now} />
              </>
            ) : (
              // Con preguntas LIVE a la vista, los ejemplos DEMO quedan recogidos: siguen a un toque y con su etiqueta.
              <details className="group rounded-2xl border bg-card">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold">
                  <span>Ejemplos DEMO · {demo.length}</span>
                  <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="flex flex-col gap-2 border-t p-2">
                  <p className="px-2 pt-1 text-xs text-muted-foreground">{DEMO_NOTE}</p>
                  <RowList questions={demo} now={now} flat />
                </div>
              </details>
            )
          ) : null}
        </section>
      </div>
      {proofLinks || (defaultView && activity.length > 0) ? (
        <aside aria-label="Prueba y actividad" className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20">
          {proofLinks}
          {defaultView ? <RecentActivity events={activity.slice(0, 4)} now={now} /> : null}
        </aside>
      ) : null}
    </div>
  );
}

const DEMO_NOTE = "Datos de prueba: sirven para ver el ciclo completo y no cuentan en rankings reales.";
/** Filas a la vista antes de «Ver N más»: una pantalla de teléfono, no un scroll largo. */
const VISIBLE = 6;

function ListHeader({ id, title, count }: { id: string; title: string; count?: number }) {
  return (
    <h2 id={id} className="flex items-baseline justify-between gap-3 text-lg font-bold">
      {title}
      {count ? <span className="text-sm font-normal text-muted-foreground">{count}</span> : null}
    </h2>
  );
}

/** Destacadas en un carrusel que se desliza de lado: ocupan una sola franja de alto fijo. */
function Carousel({ id, title, questions, now }: { id: string; title: string; questions: RadarQuestion[]; now: number }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <ListHeader id={id} title={title} />
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {questions.map((q) => (
          <li key={q.id} className="w-[84%] shrink-0 snap-start sm:w-[300px]">
            <RadarCard question={q} phase={phaseOf(q, now)} now={now} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Lista densa de filas; lo que pasa de `VISIBLE` queda tras «Ver N más». */
function RowList({ questions, now, flat = false }: { questions: RadarQuestion[]; now: number; flat?: boolean }) {
  const shown = questions.slice(0, VISIBLE);
  const rest = questions.slice(VISIBLE);
  const box = cn("flex flex-col divide-y overflow-hidden", flat ? "" : "rounded-2xl border bg-card");
  return (
    <div className="flex flex-col gap-2">
      <ul className={box}>
        {shown.map((q) => (
          <QuestionRow key={q.id} question={q} phase={phaseOf(q, now)} now={now} />
        ))}
      </ul>
      {rest.length > 0 ? (
        <details className="group flex flex-col gap-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-2 rounded-xl text-sm font-semibold text-link hover:bg-muted group-open:mb-2">
            <span className="group-open:hidden">Ver {rest.length} más</span>
            <span className="hidden group-open:inline">Mostrar menos</span>
            <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <ul className={box}>
            {rest.map((q) => (
              <QuestionRow key={q.id} question={q} phase={phaseOf(q, now)} now={now} />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

function AsideLink({ href, icon: Icon, children }: { href: string; icon: typeof ShieldCheck; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold hover:bg-muted">
      <Icon aria-hidden="true" className="size-4 text-link" />
      <span className="flex-1">{children}</span>
      <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
    </Link>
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

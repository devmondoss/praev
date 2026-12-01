import { Suspense } from "react";

import { SearchX } from "lucide-react";

import { CategoryTiles } from "@/components/radar/category-tiles";
import { RadarCard } from "@/components/radar/radar-card";
import { RadarFilters } from "@/components/radar/radar-filters";
import { RadarHero } from "@/components/radar/radar-hero";
import { Skeleton } from "@/components/ui/skeleton";
import {
  countByCategory,
  parseRadarFilters,
  phaseOf,
  type RadarQuestion,
  radarSummary,
  selectRadar,
} from "@/lib/radar";
import { DatabaseNotConfiguredError, getDb } from "@/server/db/client";
import { postgresDb } from "@/server/db/sql";
import { requestNow } from "@/server/clock";
import { loadRadar } from "@/server/radar";

export default function RadarPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<RadarSkeleton />}>
      <RadarResults searchParams={searchParams} />
    </Suspense>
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

async function RadarResults({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  // Hora y datos por petición: el estado abierta/cerrada depende del momento.
  const now = await requestNow();
  const filters = parseRadarFilters(await searchParams);
  const result = await load();

  if (!result.ok) {
    return (
      <>
        <h1 className="text-3xl font-bold">Radar</h1>
        <RadarFilters filters={filters} />
        <Notice title="Radar no disponible" body={result.message} />
      </>
    );
  }

  const summary = radarSummary(result.questions, now);
  // Los conteos de los mosaicos siguen estado y modo, no la categoría elegida.
  const categoryCounts = countByCategory(selectRadar(result.questions, { ...filters, category: "all" }, now));
  const selected = selectRadar(result.questions, filters, now);
  const live = selected.filter((q) => q.spec.mode === "LIVE");
  const demo = selected.filter((q) => q.spec.mode === "DEMO");

  return (
    <>
      <RadarHero open={summary.open} nextClosesAt={summary.nextClosesAt} now={now} />
      <RadarFilters filters={filters} />
      <CategoryTiles filters={filters} counts={categoryCounts} />
      {selected.length === 0 ? (
        <Notice
          title={result.questions.length === 0 ? "No hay preguntas publicadas todavía" : "Ninguna pregunta coincide con estos filtros"}
          body={
            result.questions.length === 0
              ? "Las primeras preguntas LIVE llegan pronto."
              : "Prueba con otro estado o filtro."
          }
        />
      ) : null}
      {live.length > 0 ? <Section id="radar-live" title="LIVE" questions={live} now={now} /> : null}
      {demo.length > 0 ? (
        <Section
          id="radar-demo"
          title="DEMO"
          note="Datos de prueba: no cuentan en rankings reales."
          questions={demo}
          now={now}
        />
      ) : null}
    </>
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
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 id={id} className="text-base font-bold">
          {title} <span className="font-normal text-muted-foreground">{questions.length}</span>
        </h2>
        {note ? <p className="text-[13px] text-muted-foreground">{note}</p> : null}
      </div>
      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        {questions.map((q) => (
          <RadarCard key={q.id} question={q} phase={phaseOf(q, now)} now={now} />
        ))}
      </div>
    </section>
  );
}

function RadarSkeleton() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <span className="sr-only">Cargando preguntas…</span>
      <Skeleton className="h-20 w-40 rounded-2xl" />
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[88px] rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-44 w-full rounded-3xl" />
    </div>
  );
}

function Notice({ title, body }: { title: string; body?: string }) {
  return (
    <section
      aria-live="polite"
      className="flex flex-col items-center gap-2 rounded-3xl border border-dashed px-6 py-10 text-center"
    >
      <SearchX aria-hidden="true" className="size-6 text-muted-foreground" />
      <h2 className="text-base font-semibold">{title}</h2>
      {body ? <p className="max-w-sm text-[15px] leading-6 text-muted-foreground">{body}</p> : null}
    </section>
  );
}

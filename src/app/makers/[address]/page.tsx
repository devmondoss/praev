import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ChevronDown, ExternalLink } from "lucide-react";
import { Suspense } from "react";

import { CATEGORIES, type CategoryId, isCategoryEnabled } from "@/domain/questions/categories";
import { categoryStyle, TONE_CLASS } from "@/lib/category-style";
import { cn } from "@/lib/utils";

import { SectionRule, StatGrid } from "@/components/question/stat-grid";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBpsPercent, shortAddress } from "@/lib/question-view";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ApiError } from "@/server/api/http";
import { getMakerApi } from "@/server/api/makers";
import { refreshIfStale } from "@/server/chain/refresh";
import { getDb } from "@/server/db/client";
import { findDeploymentId } from "@/server/db/deployments";
import { postgresDb } from "@/server/db/sql";
import { getServerEnv } from "@/server/env";

export const metadata: Metadata = { title: "Perfil del pronosticador" };

export default function MakerPage({ params, searchParams }: PageProps<"/makers/[address]">) {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <Maker params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const ENABLED = (Object.keys(CATEGORIES) as CategoryId[]).filter(isCategoryEnabled);

/** `+0,070` / `−0,020`: diferencia de Brier con el signo siempre visible. */
const signed = (value: number) => `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(3).replace(".", ",")}`;
const brierText = (value: number) => value.toFixed(3).replace(".", ",");

async function Maker({
  params,
  searchParams,
}: {
  params: PageProps<"/makers/[address]">["params"];
  searchParams: PageProps<"/makers/[address]">["searchParams"];
}) {
  await connection();
  const { address } = await params;
  const rawCategory = (await searchParams).categoria;
  const categoryParam = typeof rawCategory === "string" && ENABLED.includes(rawCategory as CategoryId) ? rawCategory : null;
  const db = postgresDb(getDb());
  const deploymentId = await findDeploymentId(db, DEPLOYMENT);
  if (!deploymentId) notFound();
  await refreshIfStale(db, deploymentId, { rpcUrl: getServerEnv().STELLAR_RPC_URL });
  let profile;
  try {
    profile = await getMakerApi(db, deploymentId, address, new URLSearchParams(categoryParam ? { category: categoryParam } : {}));
  } catch (error) {
    if (error instanceof ApiError && error.code === "INVALID_INPUT") notFound();
    throw error;
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/makers" className="inline-flex min-h-11 w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        Volver al historial
      </Link>
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Historial del pronosticador</p>
        <h1 className="break-all text-xl font-bold">{shortAddress(address)}</h1>
        <details className="group w-fit">
          <summary className="min-h-11 cursor-pointer text-xs text-link underline underline-offset-4">Ver dirección completa</summary>
          <p className="break-all rounded-lg border bg-muted p-3 font-mono text-xs leading-5 text-muted-foreground">{address}</p>
        </details>
      </header>

      <nav aria-label="Filtrar por tema" className="flex flex-wrap items-center gap-2">
        {ENABLED.map((id) => {
          const current = categoryParam === id;
          const { short, tone, icon: Icon } = categoryStyle(id, CATEGORIES[id].label);
          return (
            <Link
              key={id}
              href={current ? `/makers/${address}` : `/makers/${address}?categoria=${id}`}
              aria-current={current ? "page" : undefined}
              className={cn("inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold", current ? "border-foreground bg-card" : "border-transparent", TONE_CLASS[tone])}
            >
              <Icon aria-hidden="true" className="size-3.5" />
              {short}
            </Link>
          );
        })}
      </nav>

      {profile.stats.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Aún no hay resultados para mostrar en este perfil.</p>
      ) : (
        profile.stats.map((s) => (
          <section key={s.mode} aria-label={`Métricas ${s.mode}`} className="flex flex-col gap-3 rounded-xl border bg-card p-3">
            <div className="flex items-center gap-2">
              <Badge variant={s.mode === "LIVE" ? "secondary" : "outline"} className={s.mode === "DEMO" ? "border-warning/40 bg-warning-soft text-warning" : ""}>
                {s.mode}
              </Badge>
              <Badge variant="outline">{s.kind === "agent" ? "IA" : "Humano"}</Badge>
              {s.provisional ? <Badge variant="outline" className="border-warning/50 text-warning">Provisional</Badge> : null}
            </div>
            <StatGrid
              cells={[
                { label: "Casos", value: String(s.n), hint: s.provisional ? `Provisional: menos de ${profile.minSample}` : "Preguntas resueltas", strong: true },
                { label: "Error (Brier)", help: "brier", value: s.brier === null ? "—" : s.brier.toFixed(3).replace(".", ","), hint: "Menor es mejor" },
                { label: "Mejora vs. referencia", help: "skill", value: s.skill === null ? "N/D" : `${(s.skill * 100).toFixed(0)} %`, hint: "Frente al punto de partida" },
              ]}
            />
            <p className="text-xs leading-5 text-muted-foreground">
              Aciertos: {s.hitRate === null ? "—" : formatBpsPercent(Math.round(s.hitRate * 10_000))} ({s.hits}/{s.decided}
              {s.undecided > 0 ? `, ${s.undecided} sin inclinarse por SÍ o NO` : ""}).
              {s.mode === "DEMO" ? " Ejemplo: no cuenta en rankings LIVE." : ""}
            </p>
            <details className="group rounded-lg border bg-background">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm font-semibold">
                <span>Comparar con otras personas y la IA</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="flex flex-col gap-3 border-t p-3">
                <p className="text-xs leading-5 text-muted-foreground">La comparación usa preguntas que ambas partes pronosticaron. Un valor positivo indica menor error que el grupo comparado.</p>
                <StatGrid
                  cells={[
                    {
                      label: "Frente al consenso humano",
                      value: s.versusConsensus ? signed(s.versusConsensus.edge) : "N/D",
                      hint: s.versusConsensus ? `Tu error ${brierText(s.versusConsensus.own)} · grupo ${brierText(s.versusConsensus.peer)} · ${s.versusConsensus.n} preguntas` : "Aún no hay otros pronósticos humanos en común",
                    },
                    {
                      label: "Frente a la IA",
                      value: s.versusAi ? signed(s.versusAi.edge) : "N/D",
                      hint: s.versusAi ? `Tu error ${brierText(s.versusAi.own)} · IA ${brierText(s.versusAi.peer)} · ${s.versusAi.n} preguntas` : s.kind === "agent" ? "Este perfil es de la IA" : "La IA aún no pronostica en estas preguntas",
                    },
                    { label: "Simulación", value: "Local", hint: "Cada persona calcula y guarda su decisión en su navegador" },
                  ]}
                />
                <p className="text-xs leading-5 text-muted-foreground">Las preguntas LIVE y DEMO se mantienen separadas. La comparación con la IA solo aparece cuando hay preguntas en común. No se muestra un resultado económico agregado: la simulación de cada persona queda en su navegador.</p>
              </div>
            </details>
            <details className="group rounded-lg border bg-background">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm font-semibold">
                <span>Ver calibración</span>
                <span aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-180">⌄</span>
              </summary>
              <div className="border-t p-3">
              {s.calibration ? (
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[22rem] text-xs">
                  <caption className="border-b p-2 text-left font-semibold">Cuando dijo esta probabilidad, cuántas veces pasó SÍ</caption>
                  <thead className="text-muted-foreground">
                    <tr>
                      <th scope="col" className="p-2 text-left font-normal">Dijiste</th>
                      <th scope="col" className="p-2 text-right font-normal">Pasó SÍ</th>
                      <th scope="col" className="p-2 text-right font-normal">Pronósticos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.calibration.map((bin) => (
                      <tr key={bin.fromBps} className="border-t">
                        <th scope="row" className="p-2 text-left font-normal">
                          {bin.fromBps / 100}–{bin.toBps / 100} % <span className="text-muted-foreground">(media {formatBpsPercent(bin.meanBps)})</span>
                        </th>
                        <td className="p-2 text-right font-semibold">{formatBpsPercent(bin.observedBps)}</td>
                        <td className="p-2 text-right">{bin.n}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm leading-5 text-muted-foreground">Se muestra al reunir {profile.minSample} preguntas resueltas. Con una muestra menor, el patrón sería poco fiable.</p>
            )}
              </div>
            </details>
          </section>
        ))
      )}

      <section aria-labelledby="historial" className="flex flex-col gap-3">
        <SectionRule id="historial" title="Historial" count={String(profile.history.length).padStart(2, "0")} />
        {profile.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin pronósticos sellados.</p>
        ) : (
          <ul className="flex flex-col gap-px border bg-border">
            {profile.history.map((h) => (
              <li key={h.questionId} className="flex flex-col gap-1 bg-background p-3">
                <Link href={`/q/${h.questionId}`} className="text-sm font-semibold leading-snug underline-offset-4 hover:underline">
                  {h.title}
                </Link>
                <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                  <span>v{h.seq}</span>
                  {h.scored ? (
                    <span>
                      Pronóstico {formatBpsPercent(h.scored.probabilityBps)} · resultado {h.scored.outcome === "YES" ? "SÍ" : "NO"} · {h.scored.mode}
                    </span>
                  ) : (
                    <span>Aún sin puntuar</span>
                  )}
                  <a href={h.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-link underline underline-offset-4">
                    Ver transacción <ExternalLink aria-hidden="true" className="size-3" />
                  </a>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

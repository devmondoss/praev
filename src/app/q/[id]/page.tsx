import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, ShieldCheck } from "lucide-react";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { CategoryTag } from "@/components/ui/category-tag";
import { EventIcon } from "@/components/ui/event-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTabs } from "@/components/ui/tabs";
import { BriefBlock } from "@/components/question/brief-block";
import { DecisionSimulator } from "@/components/question/decision-simulator";
import { SeriesChart } from "@/components/question/series-chart";
import { ResolutionBlock } from "@/components/question/resolution-block";
import { SealedList } from "@/components/question/sealed-list";
import { FactLine, SectionRule, StatGrid } from "@/components/question/stat-grid";
import { PayButton } from "@/components/payments/pay-button";
import { ThesisForm } from "@/components/question/thesis-form";
import { categoryStyle, TONE_ACCENT } from "@/lib/category-style";
import { priceRange } from "@/lib/market";
import { categoryLabel, countryName, displayTitle, distanceLabel, formatPet, formatPetShort } from "@/lib/radar";
import { ANCHOR_METHOD_LABEL, describeRule, formatBpsPercent, formatScaled, shortAddress } from "@/lib/question-view";
import { cn } from "@/lib/utils";
import { ApiError } from "@/server/api/http";
import { requestNow } from "@/server/clock";
import { getDb } from "@/server/db/client";
import { postgresDb } from "@/server/db/sql";
import { loadQuestionDetail } from "@/server/question-detail";
import { loadQuestionSeries } from "@/server/question-series";

export const metadata: Metadata = { title: "Pregunta" };

export default function QuestionPage({ params }: PageProps<"/q/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Detail params={params} />
    </Suspense>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-5">
      <span className="sr-only">Cargando la pregunta…</span>
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}

async function Detail({ params }: { params: PageProps<"/q/[id]">["params"] }) {
  const { id } = await params;
  const now = await requestNow();
  let data;
  try {
    data = await loadQuestionDetail(postgresDb(getDb()), id);
  } catch (error) {
    if (error instanceof ApiError && (error.code === "QUESTION_NOT_FOUND" || error.code === "INVALID_INPUT")) notFound();
    throw error;
  }
  if (!data) notFound();
  const { detail, forecasts } = data;
  const { spec } = detail;
  const series = await loadQuestionSeries(postgresDb(getDb()), spec);
  const open = detail.status === "OPEN" && now < spec.closesAt;
  const demo = spec.mode === "DEMO";

  const sealedBadge = String(detail.sealedCount ?? forecasts.items.length);

  return (
    <article aria-labelledby="titulo" className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link href="/" className="tap-44 inline-flex min-h-11 w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        Volver a preguntas
      </Link>

      <header className={cn("flex flex-col gap-3 rounded-xl border border-l-4 bg-card p-4", TONE_ACCENT[categoryStyle(spec.category, categoryLabel(spec.category)).tone])}>
        <div className="flex items-center gap-3">
          <EventIcon category={spec.category} subcategory={spec.subcategory} className="size-10" />
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <CategoryTag category={spec.category} subcategory={spec.subcategory} />
              {demo ? (
                <Badge variant="outline" className="border-warning/40 bg-warning-soft font-semibold text-warning">
                  DEMO
                </Badge>
              ) : (
                <Badge variant="secondary" className="font-semibold">
                  LIVE
                </Badge>
              )}
              {/* «Abierta» ya lo dice la cuenta regresiva; la etiqueta solo aparece cuando el estado cambia. */}
              {open ? null : <Badge variant="outline">{statusLabel(detail.status, open)}</Badge>}
            </div>
          </div>
        </div>
        <h1 id="titulo" className="text-xl font-bold leading-snug sm:text-2xl">
          {displayTitle(spec.title)}
        </h1>
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{now < spec.closesAt ? `Cierra en ${distanceLabel(now, spec.closesAt)}` : "Cerró"}</span>
          {" · "}
          <time dateTime={new Date(spec.closesAt * 1000).toISOString()}>{formatPet(spec.closesAt)}</time>
          {" · "}
          {countryName(spec.country)}
        </p>
      </header>

      {!open && detail.status === "OPEN" ? (
        <p className="rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">
          El plazo terminó. La pregunta espera la publicación de su fuente oficial.
        </p>
      ) : null}

      {/* Abierta: las cifras van en una línea para que el formulario quede a la vista (ADR-055). */}
      {open ? (
        <FactLine
          facts={[
            { label: "Referencia", value: detail.anchor ? formatBpsPercent(detail.anchor.probabilityBps) : "—", help: "ancla" },
            { label: "Límite", value: `${formatScaled(spec.thresholdScaled, spec.scale)} ${spec.unit}`, help: "umbral" },
          ]}
        />
      ) : (
        <StatGrid
          cells={[
            {
              label: "Referencia",
              help: "ancla",
              value: detail.anchor ? formatBpsPercent(detail.anchor.probabilityBps) : "—",
              hint: detail.anchor ? "Punto de partida, no pronóstico" : "Sin referencia",
            },
            {
              label: detail.revealed ? "Consenso" : "Pronósticos",
              help: detail.revealed ? "consenso" : "selladas",
              value: detail.revealed
                ? detail.consensus
                  ? formatBpsPercent(detail.consensus.medianBps)
                  : "—"
                : detail.sealedCount === null
                  ? "…"
                  : String(detail.sealedCount),
              hint: detail.revealed
                ? detail.consensus
                  ? `Mediana de ${detail.consensus.n}${detail.humanConsensus ? ` · humanos ${formatBpsPercent(detail.humanConsensus.medianBps)}` : ""}`
                  : "Sin pronósticos revelados"
                : "Se revela al cierre",
              strong: true,
            },
            { label: "Límite", help: "umbral", value: `${formatScaled(spec.thresholdScaled, spec.scale)}`, hint: spec.unit },
          ]}
        />
      )}

      {detail.resolution ? (
        <ResolutionBlock
          resolution={detail.resolution}
          proofHref={`/api/v1/proof/${spec.id}`}
          verifyHref={`/verify/${spec.id}`}
          sourceLabel={`${spec.source.name} · ${spec.source.stationOrSeries}`}
          demo={demo}
        />
      ) : null}

      <PageTabs
        label="Secciones de la pregunta"
        tabs={[
          {
            id: "tesis",
            label: open ? "Pronosticar" : "Pronósticos",
            badge: sealedBadge,
            content: (
              <>
                {open ? (
                  <ThesisForm
                    questionId={spec.id}
                    closesAt={spec.closesAt}
                    anchorBps={detail.anchor?.probabilityBps ?? null}
                    curator={spec.curator}
                    resolver={spec.resolver}
                    demo={demo}
                  />
                ) : null}
                <SealedList forecasts={forecasts} questionId={spec.id} />
              </>
            ),
          },
          {
            id: "datos",
            label: "Evidencia",
            content: (
              <>
                {series ? <SeriesChart series={series} /> : null}
                {detail.brief ? <BriefBlock brief={detail.brief} /> : null}
                <section aria-labelledby="regla" className="flex flex-col gap-3">
                  <SectionRule id="regla" title="Cómo se resuelve" />
                  <p className="text-sm leading-6">
                    Fuente: <span className="font-semibold">{spec.source.name}</span> · {spec.source.stationOrSeries}
                    {spec.mode === "LIVE" ? (
                      <a href={spec.source.url} target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex items-center gap-1 text-link underline underline-offset-4">
                        ver fuente <ExternalLink aria-hidden="true" className="size-3" />
                      </a>
                    ) : null}
                  </p>
                  {detail.anchor ? (
                    <p className="text-xs leading-5 text-muted-foreground">
                      Ancla: {ANCHOR_METHOD_LABEL[detail.anchor.method] ?? detail.anchor.method}
                      {detail.anchor.sampleSize > 0 ? `, ${detail.anchor.sampleSize} casos` : ""}. No es un pronóstico.
                    </p>
                  ) : null}
                  <details className="border bg-background">
                    <summary className="flex min-h-11 cursor-pointer items-center px-3 text-xs font-semibold uppercase tracking-wider">Regla completa</summary>
                    <ul className="flex flex-col gap-2 border-t p-3 text-sm leading-6 text-muted-foreground">
                      {describeRule(spec).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                      <li>
                        Observación: {formatPetShort(spec.observationStart)} → {formatPetShort(spec.observationEnd)} · se resuelve desde {formatPetShort(spec.resolveAfter)}.
                      </li>
                    </ul>
                  </details>
                </section>
              </>
            ),
          },
          {
            id: "decision",
            label: "Decisión",
            content: (
              <>
                <section aria-labelledby="importa" className="flex flex-col gap-3">
                  <SectionRule id="importa" title="Por qué importa" />
                  <div className="flex flex-col gap-2 text-sm leading-6">
                    {spec.economicImpact ? <p>{spec.economicImpact}</p> : null}
                    {spec.humanImpact ? <p>{spec.humanImpact}</p> : null}
                    <p className="text-muted-foreground">
                      <span className="font-semibold text-foreground">Decisión:</span> {spec.decisionContext}
                    </p>
                    {spec.requester ? <p className="text-xs text-muted-foreground">Propuesta por {shortAddress(spec.requester)}</p> : null}
                  </div>
                </section>
                <DecisionSimulator
                  questionId={spec.id}
                  closesAt={spec.closesAt}
                  probabilityBps={detail.consensus?.medianBps ?? detail.anchor?.probabilityBps ?? null}
                  probabilitySource={detail.consensus ? "consensus" : detail.anchor ? "anchor" : null}
                  outcome={detail.resolution?.outcome ?? null}
                />
                {/* Precio fijo a la tesorería pública (ADR-043): no cambia la resolución ni reparte nada según el resultado. */}
                <details className="group rounded-xl border bg-card">
                  <summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-x-2 px-4 py-2 text-sm font-semibold">
                    <span className="text-link">Respaldar la pregunta</span>
                    <span className="text-xs font-normal text-muted-foreground">{priceRange("sponsor")} de prueba</span>
                  </summary>
                  <PayButton target={{ purpose: "sponsor", questionId: spec.id }} bare className="rounded-t-none border-0 border-t" />
                </details>
              </>
            ),
          },
          {
            id: "prueba",
            label: "Verificar",
            content: (
              <section aria-labelledby="prueba" className="flex flex-col gap-3">
                <SectionRule id="prueba" title="Prueba pública" />
                <ul className="flex flex-col gap-3 text-sm">
                  <li>
                    <a href={detail.proof.explorer.contract} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-link underline underline-offset-4">
                      Contrato en Stellar testnet <ExternalLink aria-hidden="true" className="size-3" />
                    </a>
                  </li>
                  {detail.proof.explorer.createdTx ? (
                    <li>
                      <a href={detail.proof.explorer.createdTx} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-link underline underline-offset-4">
                        Transacción de creación <ExternalLink aria-hidden="true" className="size-3" />
                      </a>
                    </li>
                  ) : null}
                  <li>
                    <Link href={`/verify/${spec.id}`} className="inline-flex min-h-11 items-center gap-1 text-link underline underline-offset-4">
                      <ShieldCheck aria-hidden="true" className="size-3.5" /> Verificar en tu navegador
                    </Link>
                  </li>
                  <li className="break-all font-mono text-[11px] text-muted-foreground">specHash {detail.proof.specHash}</li>
                </ul>
              </section>
            ),
          },
        ]}
      />
    </article>
  );
}

function statusLabel(status: string, open: boolean): string {
  if (status === "OPEN") return open ? "Abierta" : "Por resolver";
  return { RESOLVED: "Resuelta", INVALID: "Invalidada", CANCELLED: "Cancelada" }[status] ?? status;
}

import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronDown } from "lucide-react";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { PageIntro } from "@/components/ui/page-intro";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBpsPercent, shortAddress } from "@/lib/question-view";
import { cn } from "@/lib/utils";
import { listMakersApi } from "@/server/api/makers";
import { refreshIfStale } from "@/server/chain/refresh";
import { getDb } from "@/server/db/client";
import { findDeploymentId } from "@/server/db/deployments";
import { postgresDb } from "@/server/db/sql";
import { getServerEnv } from "@/server/env";
import { DEPLOYMENT } from "@/lib/stellar/deployment";

import { Hint } from "@/components/ui/hint";
import type { GlossaryKey } from "@/lib/glossary";

export const metadata: Metadata = { title: "Historial de pronósticos" };

export default function MakersPage({ searchParams }: PageProps<"/makers">) {
  return (
    <>
      <PageIntro
        title="Historial de pronósticos"
        lead="Compara cómo les fue a personas y sistemas de IA. Cada resultado se calcula con preguntas ya resueltas."
      />
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <Makers searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Makers({ searchParams }: { searchParams: PageProps<"/makers">["searchParams"] }) {
  await connection();
  const raw = (await searchParams)["modo"];
  const mode = raw === "DEMO" ? "DEMO" : "LIVE";
  const db = postgresDb(getDb());
  const deploymentId = await findDeploymentId(db, DEPLOYMENT);
  const result = deploymentId
    ? (await refreshIfStale(db, deploymentId, { rpcUrl: getServerEnv().STELLAR_RPC_URL }), await listMakersApi(db, deploymentId, new URLSearchParams({ mode })))
    : { mode, minSample: 20, items: [] };

  return (
    <>
      <details className="group rounded-xl border bg-card">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold">
          <span>Cómo leer estas métricas</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="flex flex-col gap-2 border-t px-4 py-3 text-sm leading-5 text-muted-foreground">
          <p>Los resultados se recalculan desde el registro público. LIVE y DEMO siempre se comparan por separado.</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong className="text-foreground">Casos:</strong> preguntas resueltas que entran en la muestra.</li>
            <li><strong className="text-foreground">Error (Brier):</strong> mide cuánto se alejó cada probabilidad; menor es mejor.</li>
            <li><strong className="text-foreground">Aciertos:</strong> porcentaje de respuestas SÍ/NO correctas.</li>
          </ul>
          <p>Con menos de {result.minSample} casos, el perfil es provisional y no aparece en un ranking.</p>
        </div>
      </details>
      <nav aria-label="Tipo de historial" className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border">
        {(["LIVE", "DEMO"] as const).map((m) => (
          <Link
            key={m}
            href={m === "LIVE" ? "/makers" : "/makers?modo=DEMO"}
            aria-current={mode === m ? "page" : undefined}
            className={cn("flex min-h-11 items-center justify-center bg-background px-2 text-center text-sm font-semibold", mode === m && "bg-primary text-primary-foreground")}
          >
            {m === "LIVE" ? "LIVE · reales" : "DEMO · ejemplos"}
          </Link>
        ))}
      </nav>
      {result.items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center text-sm leading-6 text-muted-foreground">
          <p>
            {mode === "LIVE" ? "Aún no hay perfiles LIVE." : "Aún no hay perfiles DEMO."} Aparecerán cuando haya preguntas resueltas con pronósticos revelados.
          </p>
          {mode === "LIVE" ? (
            <Link href="/makers?modo=DEMO" className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-4">
              Ver cómo se ve un historial con ejemplos DEMO
            </Link>
          ) : null}
        </div>
      ) : (
        <ul className="flex flex-col gap-px overflow-hidden rounded-xl border bg-border">
          {result.items.map((m) => (
            <li key={`${m.mode}:${m.address}`}>
              <Link href={`/makers/${m.address}`} className="flex flex-col gap-3 bg-background p-4 hover:bg-muted">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{shortAddress(m.address)}</span>
                  <span className="flex gap-1">
                    <Badge variant="outline">{m.kind === "agent" ? "IA" : "Humano"}</Badge>
                    {m.provisional ? <Badge variant="outline" className="border-warning/50 text-warning">Provisional</Badge> : null}
                  </span>
                </div>
                <dl className="grid grid-cols-3 gap-3 text-xs">
                  <Stat label="Casos" value={String(m.n)} />
                  <Stat label="Error (Brier)" help="brier" value={m.brier === null ? "—" : m.brier.toFixed(3).replace(".", ",")} />
                  <Stat label="Aciertos" value={m.hitRate === null ? "—" : formatBpsPercent(Math.round(m.hitRate * 10_000))} />
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Stat({ label, value, help }: { label: string; value: string; help?: GlossaryKey }) {
  return (
    <div className="flex flex-col">
      <dt className="flex items-center gap-0.5 text-xs text-muted-foreground">
        {label}
        {help ? <Hint term={help} className="-my-1" /> : null}
      </dt>
      <dd className="font-heading text-base font-bold">{value}</dd>
    </div>
  );
}

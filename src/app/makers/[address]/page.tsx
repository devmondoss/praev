import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Suspense } from "react";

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

export const metadata: Metadata = { title: "Perfil del maker" };

export default function MakerPage({ params }: PageProps<"/makers/[address]">) {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <Maker params={params} />
    </Suspense>
  );
}

async function Maker({ params }: { params: PageProps<"/makers/[address]">["params"] }) {
  await connection();
  const { address } = await params;
  const db = postgresDb(getDb());
  const deploymentId = await findDeploymentId(db, DEPLOYMENT);
  if (!deploymentId) notFound();
  await refreshIfStale(db, deploymentId, { rpcUrl: getServerEnv().STELLAR_RPC_URL });
  let profile;
  try {
    profile = await getMakerApi(db, deploymentId, address);
  } catch (error) {
    if (error instanceof ApiError && error.code === "INVALID_INPUT") notFound();
    throw error;
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/makers" className="inline-flex w-fit items-center gap-1 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        Makers
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="break-all text-xl font-bold">{shortAddress(address)}</h1>
        <p className="break-all font-mono text-[11px] text-muted-foreground">{address}</p>
      </header>

      {profile.stats.length === 0 ? (
        <p className="border border-dashed p-6 text-center text-sm text-muted-foreground">Sin historial puntuado todavía.</p>
      ) : (
        profile.stats.map((s) => (
          <section key={s.mode} aria-label={`Métricas ${s.mode}`} className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Badge variant={s.mode === "LIVE" ? "secondary" : "outline"} className={s.mode === "DEMO" ? "border-warning/40 bg-warning-soft text-warning" : ""}>
                {s.mode}
              </Badge>
              <Badge variant="outline">{s.kind === "agent" ? "IA" : "Humano"}</Badge>
              {s.provisional ? <Badge variant="outline" className="border-warning/50 text-warning">Provisional</Badge> : null}
            </div>
            <StatGrid
              cells={[
                { label: "Preguntas (n)", value: String(s.n), hint: s.provisional ? `Provisional: menos de ${profile.minSample}` : undefined, strong: true },
                { label: "Brier", value: s.brier === null ? "—" : s.brier.toFixed(3).replace(".", ","), hint: "Menor es mejor" },
                { label: "Skill vs ancla", value: s.skill === null ? "N/D" : `${(s.skill * 100).toFixed(0)} %`, hint: "Sobre el mismo subconjunto" },
              ]}
            />
            <p className="text-xs text-muted-foreground">
              Acierto: {s.hitRate === null ? "—" : formatBpsPercent(Math.round(s.hitRate * 10_000))} ({s.hits}/{s.decided}
              {s.undecided > 0 ? `, ${s.undecided} con 50 % aparte` : ""}). {s.mode === "DEMO" ? "DEMO: no cuenta en rankings reales." : ""}
            </p>
          </section>
        ))
      )}

      <section aria-labelledby="historial" className="flex flex-col gap-3">
        <SectionRule id="historial" title="Historial" count={String(profile.history.length).padStart(2, "0")} />
        {profile.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin tesis selladas.</p>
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
                      {formatBpsPercent(h.scored.probabilityBps)} → {h.scored.outcome === "YES" ? "SÍ" : "NO"} ({h.scored.mode})
                    </span>
                  ) : (
                    <span>Aún sin puntuar</span>
                  )}
                  <a href={h.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-link underline underline-offset-4">
                    tx <ExternalLink aria-hidden="true" className="size-3" />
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

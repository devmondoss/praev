import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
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

export const metadata: Metadata = { title: "Makers" };

export default function MakersPage({ searchParams }: PageProps<"/makers">) {
  return (
    <>
      <h1 className="text-2xl font-bold">Makers</h1>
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
      <p className="text-sm leading-6 text-muted-foreground">
        Los makers son las personas (y los agentes de IA) que pronostican en praev. Aquí ves cómo les fue: su historial se recalcula desde la cadena, así que no hay que confiar en praev. LIVE y DEMO nunca se mezclan.
      </p>
      <nav aria-label="Modo" className="grid grid-cols-2 gap-px border bg-border">
        {(["LIVE", "DEMO"] as const).map((m) => (
          <Link
            key={m}
            href={m === "LIVE" ? "/makers" : "/makers?modo=DEMO"}
            aria-current={mode === m ? "true" : undefined}
            className={cn("bg-background py-3 text-center text-xs font-bold uppercase tracking-wider", mode === m && "bg-primary text-primary-foreground")}
          >
            {m}
          </Link>
        ))}
      </nav>
      {result.items.length === 0 ? (
        <p className="border border-dashed p-6 text-center text-sm text-muted-foreground">
          Sin historial {mode === "LIVE" ? "LIVE" : "DEMO"} todavía: los perfiles aparecen cuando haya preguntas resueltas con tesis reveladas.
        </p>
      ) : (
        <ul className="flex flex-col gap-px border bg-border">
          {result.items.map((m) => (
            <li key={`${m.mode}:${m.address}`}>
              <Link href={`/makers/${m.address}`} className="flex flex-col gap-2 bg-background p-3 hover:bg-muted">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{shortAddress(m.address)}</span>
                  <span className="flex gap-1">
                    <Badge variant="outline">{m.kind === "agent" ? "IA" : "Humano"}</Badge>
                    {m.provisional ? <Badge variant="outline" className="border-warning/50 text-warning">Provisional</Badge> : null}
                  </span>
                </div>
                <dl className="grid grid-cols-4 gap-2 text-xs">
                  <Stat label="n" value={String(m.n)} />
                  <Stat label="Brier" help="brier" value={m.brier === null ? "—" : m.brier.toFixed(3).replace(".", ",")} />
                  <Stat label="Skill" help="skill" value={m.skill === null ? "—" : `${(m.skill * 100).toFixed(0)} %`} />
                  <Stat label="Acierto" value={m.hitRate === null ? "—" : formatBpsPercent(Math.round(m.hitRate * 10_000))} />
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs leading-5 text-muted-foreground">
        n &lt; {result.minSample}: «Provisional», sin ranking. Brier: menor es mejor. Skill: mejora frente al ancla histórica. No es un score universal ni rendimiento financiero.
      </p>
    </>
  );
}

function Stat({ label, value, help }: { label: string; value: string; help?: GlossaryKey }) {
  return (
    <div className="flex flex-col">
      <dt className="flex items-center gap-0.5 text-[11px] uppercase tracking-wider text-muted-foreground">
        {label}
        {help ? <Hint term={help} className="-my-1" /> : null}
      </dt>
      <dd className="font-heading text-base font-bold">{value}</dd>
    </div>
  );
}

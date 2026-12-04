import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";

import { SectionRule } from "@/components/question/stat-grid";
import { VerifyPanel } from "@/components/question/verify-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { DEPLOYMENT, explorerContractUrl } from "@/lib/stellar/deployment";
import { ApiError } from "@/server/api/http";
import { listForecastsApi, proofApi } from "@/server/api/questions";
import { refreshIfStale } from "@/server/chain/refresh";
import { getDb } from "@/server/db/client";
import { findDeploymentId } from "@/server/db/deployments";
import { postgresDb } from "@/server/db/sql";
import { getServerEnv } from "@/server/env";
import { connection } from "next/server";

export const metadata: Metadata = { title: "Verificar" };

export default function VerifyPage({ params }: PageProps<"/verify/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <Verify params={params} />
    </Suspense>
  );
}

async function Verify({ params }: { params: PageProps<"/verify/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const db = postgresDb(getDb());
  const deploymentId = await findDeploymentId(db, DEPLOYMENT);
  if (!deploymentId) notFound();
  await refreshIfStale(db, deploymentId, { rpcUrl: getServerEnv().STELLAR_RPC_URL });
  let proof;
  let forecasts;
  try {
    proof = await proofApi(db, deploymentId, id);
    forecasts = await listForecastsApi(db, deploymentId, id, new URLSearchParams({ limit: "50" }));
  } catch (error) {
    if (error instanceof ApiError && (error.code === "PROOF_NOT_FOUND" || error.code === "QUESTION_NOT_FOUND" || error.code === "INVALID_INPUT")) notFound();
    throw error;
  }
  const revealed = forecasts.items.map((item) => ({
    address: item.address,
    seq: item.seq,
    commitment: item.commitment,
    thesis: "thesis" in item ? item.thesis : undefined,
  }));

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/q/${proof.questionId}`} className="inline-flex min-h-11 w-fit items-center gap-1 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        Pregunta
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Verificar</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Tu navegador recalcula los hashes de la pregunta, de las tesis y de la resolución, y los compara con el contrato de praev en Stellar testnet. No tienes que confiar en nosotros.
        </p>
      </header>

      <VerifyPanel
        proof={{
          questionId: proof.questionId,
          specHash: proof.specHash,
          chainId: proof.chainId,
          specBytesB64: proof.specBytesB64,
          receipts: {
            forecasts: proof.receipts.forecasts.map((f) => ({ address: f.address, seq: f.seq, commitment: f.commitment })),
            resolution: proof.receipts.resolution && { outcome: proof.receipts.resolution.outcome, evidenceHash: proof.receipts.resolution.evidenceHash },
          },
          manifestBytesB64: proof.manifestBytesB64,
        }}
        revealed={revealed}
      />

      <section aria-labelledby="fuentes" className="flex flex-col gap-3">
        <SectionRule id="fuentes" title="Compruébalo tú mismo" />
        <ul className="flex flex-col text-sm">
          <li>
            <a href={explorerContractUrl()} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-link underline underline-offset-4">
              Contrato en el explorador de Stellar
            </a>
          </li>
          <li>
            <a href={`/api/v1/proof/${proof.questionId}`} className="inline-flex min-h-11 items-center text-link underline underline-offset-4">
              Prueba completa (JSON) con la spec y el manifest
            </a>
          </li>
          <li className="break-all font-mono text-[11px] text-muted-foreground">contrato {DEPLOYMENT.contractId}</li>
        </ul>
      </section>
    </div>
  );
}

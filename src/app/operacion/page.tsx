import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { OpsPanel } from "@/components/ops/ops-panel";
import { PageIntro } from "@/components/ui/page-intro";
import { Skeleton } from "@/components/ui/skeleton";
import { localOpsEnabled } from "@/server/ops/guard";

export const metadata: Metadata = { title: "Operación local", robots: { index: false, follow: false } };

export default function OperacionPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Gate />
    </Suspense>
  );
}

/** Todo el contenido vive tras la puerta: sin `PRAEV_LOCAL_OPS=1` (o en Vercel) la ruta es un 404 sin pistas. */
async function Gate() {
  await connection();
  if (!localOpsEnabled(process.env)) notFound();
  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        title="Operación local"
        lead="Activa o desactiva la operación diaria (resolver lo vencido y publicar preguntas) y lánzala a mano. Solo existe en el servidor local del operador."
        status="Solo local · no existe en producción"
      />
      <OpsPanel />
    </div>
  );
}

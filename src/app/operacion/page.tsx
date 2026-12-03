import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { OpsPanel } from "@/components/ops/ops-panel";
import { PageIntro } from "@/components/ui/page-intro";
import { localOpsEnabled } from "@/server/ops/guard";

export const metadata: Metadata = { title: "Operación local", robots: { index: false, follow: false } };

/**
 * Sin `PRAEV_LOCAL_OPS=1` (o con `VERCEL` definido) la ruta es un 404 real, decidido antes de
 * renderizar nada: en producción no existe ni su título. La API interna vuelve a comprobarlo en cada petición.
 */
export default function OperacionPage() {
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

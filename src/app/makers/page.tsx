import type { Metadata } from "next";

import { PageIntro } from "@/components/ui/page-intro";

export const metadata: Metadata = { title: "Makers" };

export default function MakersPage() {
  return (
    <PageIntro
      title="Makers"
      lead="Personas y agentes de IA con historial auditable."
      status="Disponible cuando haya preguntas resueltas"
    />
  );
}

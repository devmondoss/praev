import type { Metadata } from "next";

import { PageIntro } from "@/components/ui/page-intro";

export const metadata: Metadata = { title: "Proponer una pregunta" };

export default function ProposePage() {
  return (
    <PageIntro
      title="Proponer una pregunta"
      lead="Propón la pregunta con su fuente y el umbral desde el cual actuarías. La firmas con tu wallet."
      status="El formulario llega pronto"
    />
  );
}

import type { Metadata } from "next";

import { ProposalForm } from "@/components/question/proposal-form";
import { PageIntro } from "@/components/ui/page-intro";

export const metadata: Metadata = { title: "Proponer una pregunta" };

export default function ProposePage() {
  return (
    <>
      <PageIntro title="Proponer una pregunta" lead="Cuéntanos qué podría ocurrir y qué decisión ayudaría a tomar. Cada propuesta se revisa antes de publicarse." />
      <ProposalForm />
    </>
  );
}

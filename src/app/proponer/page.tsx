import type { Metadata } from "next";

import { ProposalBuilder } from "@/components/question/proposal-builder";
import { PageIntro } from "@/components/ui/page-intro";

export const metadata: Metadata = { title: "Proponer una pregunta" };

export default function ProposePage() {
  return (
    <>
      <PageIntro title="Proponer una pregunta" lead="Elige con botones. El equipo la revisa antes de publicarla." />
      <ProposalBuilder />
    </>
  );
}

import type { Metadata } from "next";

import { ProposalForm } from "@/components/question/proposal-form";
import { SectionRule } from "@/components/question/stat-grid";
import { PageIntro } from "@/components/ui/page-intro";

export const metadata: Metadata = { title: "Proponer una pregunta" };

export default function ProposePage() {
  return (
    <>
      <PageIntro title="Proponer" lead="Propón una pregunta atada a una decisión tuya. La firmas con tu wallet; no se piden montos." />
      <section aria-labelledby="como" className="flex flex-col gap-2">
        <SectionRule id="como" title="Cómo funciona" />
        <ol className="flex list-inside list-decimal flex-col gap-1 text-sm leading-6 text-muted-foreground">
          <li>Cuentas qué decisión quieres informar y con qué fuente oficial se resolvería.</li>
          <li>Firmas un mensaje con tu wallet: es una firma, no una transacción ni un pago.</li>
          <li>El curador revisa tu propuesta; si la acepta, la publica con su ancla.</li>
        </ol>
      </section>
      <ProposalForm />
    </>
  );
}

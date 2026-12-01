import type { Metadata } from "next";

import { PageIntro } from "@/components/ui/page-intro";

export const metadata: Metadata = { title: "Metodología" };

export default function MethodologyPage() {
  return (
    <>
      <PageIntro
        title="Metodología"
        lead="Cómo se elige, se sella y se resuelve una pregunta."
        status="Versión completa próximamente"
      />
      <section id="fuentes" aria-labelledby="fuentes-titulo" className="flex flex-col gap-2">
        <h2 id="fuentes-titulo" className="text-lg font-bold">
          Fuentes
        </h2>
        <p className="max-w-2xl text-[15px] leading-6 text-muted-foreground">
          Cada pregunta declara su fuente oficial antes de abrirse. En el MVP: tipo de cambio de bancos centrales
          y lluvia de estaciones meteorológicas oficiales. Sin fuente verificable no hay pregunta.
        </p>
      </section>
    </>
  );
}

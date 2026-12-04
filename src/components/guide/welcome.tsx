import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { OnboardingButton } from "@/components/onboarding/onboarding-link";
import { Button } from "@/components/ui/button";

/**
 * Portada del Radar, mínima: qué es en una frase, dos botones. La explicación está en la
 * introducción (botón «?» de la cabecera y «Cómo funciona»). No depende de la base de datos.
 */
export function Welcome() {
  return (
    <section aria-labelledby="bienvenida" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h1 id="bienvenida" className="text-2xl font-bold leading-tight">
          Pronostica lo que va a pasar.
        </h1>
        <p className="text-sm text-muted-foreground">Firma tu respuesta. Una fuente oficial decide quién acertó.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild className="font-bold uppercase tracking-wider">
          <Link href="#preguntas">
            Ver preguntas
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <OnboardingButton />
      </div>
    </section>
  );
}

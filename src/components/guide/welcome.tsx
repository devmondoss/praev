import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";

import { OnboardingLink } from "@/components/onboarding/onboarding-link";
import { Button } from "@/components/ui/button";
import { WELCOME_STEPS } from "@/lib/welcome";

/**
 * Portada del Radar: lo primero que ve quien llega. Dice en una frase para qué sirve praev, da un
 * ejemplo concreto, resume el recorrido en tres pasos y deja un solo botón principal. No depende de
 * la base de datos, así que se ve aunque el Radar no cargue. Se puede plegar.
 */
export function Welcome() {
  return (
    <details open className="group border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 text-[11px] font-bold uppercase tracking-widest">
        <span>
          <span aria-hidden="true" className="text-link">
            {"// "}
          </span>
          ¿Qué es praev?
        </span>
        <ChevronDown aria-hidden="true" className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>

      <div className="flex flex-col gap-4 border-t p-3">
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-bold leading-tight sm:text-2xl">Pronostica lo que va a pasar. Demuestra que acertaste.</h1>
          <p className="text-sm leading-6 text-muted-foreground">
            praev reúne preguntas sobre hechos que le importan a la gente, como «¿subirá el dólar mañana?» o «¿lloverá en Piura?». Tú dices qué tan probable crees que
            pase y por qué. Al cerrar, una fuente oficial decide y queda a la vista, para cualquiera, quién acertó.
          </p>
        </div>

        <ol aria-label="Cómo se usa" className="flex flex-col gap-2">
          {WELCOME_STEPS.map((step, index) => (
            <li key={step.title} className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-0.5 flex size-6 shrink-0 items-center justify-center border bg-muted text-xs font-bold">
                {index + 1}
              </span>
              <p className="text-sm leading-5">
                <span className="font-semibold">{step.title}.</span> <span className="text-muted-foreground">{step.detail}</span>
              </p>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button asChild className="font-bold uppercase tracking-wider">
            <Link href="#preguntas">
              Ver preguntas abiertas
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <span className="text-xs text-muted-foreground">
            ¿Dudas? <OnboardingLink />
          </span>
        </div>

        <p className="border-t pt-3 text-xs leading-5 text-muted-foreground">
          <span className="font-semibold text-foreground">Sin apuestas ni dinero.</span> Todo corre en Stellar Testnet con XLM de prueba, que no vale nada. Las preguntas
          marcadas DEMO son ejemplos.
        </p>
      </div>
    </details>
  );
}

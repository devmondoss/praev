import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { OnboardingButton } from "@/components/onboarding/onboarding-link";
import { Button } from "@/components/ui/button";
import { HERO_STEPS, HERO_SUBTITLE, HERO_TITLE, NO_BETS_LINE, TRUST_POINTS, WALLET_LINE } from "@/lib/welcome";

/**
 * La portada explica el resultado de praev en lenguaje llano y ofrece dos caminos inmediatos.
 * No depende de la base de datos, así se conserva si el Radar tarda o falla.
 */
export function Welcome() {
  return (
    <section aria-labelledby="bienvenida" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h1 id="bienvenida" className="max-w-2xl text-2xl font-bold leading-tight sm:text-3xl">
          {HERO_TITLE}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{HERO_SUBTITLE}</p>
      </div>
      <ol aria-label="Cómo funciona en tres pasos" className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
        {HERO_STEPS.map((step, index) => (
          <li key={step.title} className="flex flex-col gap-1 bg-card p-3">
            <span aria-hidden="true" className="font-mono text-xs font-bold text-link">
              {index + 1}
            </span>
            <span className="text-sm font-semibold leading-tight">{step.title}</span>
            <span className="text-xs leading-4 text-muted-foreground">{step.body}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild className="font-semibold">
          <Link href="#preguntas">
            Explorar preguntas
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <OnboardingButton />
      </div>
      <ul aria-label="Garantías" className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
        {TRUST_POINTS.map((point) => (
          <li key={point} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-1.5 bg-link" />
            {point}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        {NO_BETS_LINE} {WALLET_LINE}
      </p>
    </section>
  );
}

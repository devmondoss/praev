import { FirstVisit } from "@/components/onboarding/onboarding";
import { HOME_TITLE, TRUST_POINTS } from "@/lib/welcome";

/**
 * Cabecera mínima de la portada (ADR-049): un título, la franja de confianza y el acceso a la
 * introducción. La explicación vive en la introducción y en la Guía; aquí mandan las preguntas.
 * No depende de la base de datos, así se conserva si el Radar tarda o falla.
 */
export function Welcome() {
  return (
    <section aria-labelledby="bienvenida" className="flex flex-col gap-0.5">
      {/* «Cómo funciona» vive en el «?» de la cabecera (ADR-057): aquí no se repite. */}
      <h1 id="bienvenida" className="text-2xl font-bold leading-tight">
        {HOME_TITLE}
      </h1>
      <p className="text-xs text-muted-foreground">{TRUST_POINTS.join(" · ")}</p>
      <FirstVisit />
    </section>
  );
}

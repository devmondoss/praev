"use client";

import { CircleHelp } from "lucide-react";

import { Button } from "@/components/ui/button";

import { openOnboarding } from "./onboarding";

/** Vuelve a abrir la introducción desde el pie. */
export function OnboardingLink() {
  return (
    <button type="button" onClick={openOnboarding} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground">
      Cómo funciona
    </button>
  );
}

/** Botón secundario para volver a ver la introducción (portada). */
export function OnboardingButton() {
  return (
    <Button type="button" variant="outline" onClick={openOnboarding} className="uppercase tracking-wider">
      Cómo funciona
    </Button>
  );
}

/** Icono «?» de la cabecera: la introducción siempre está a un toque. */
export function HelpButton() {
  return (
    <Button type="button" variant="outline" size="icon" onClick={openOnboarding}>
      <CircleHelp aria-hidden="true" />
      <span className="sr-only">Cómo funciona praev</span>
    </Button>
  );
}

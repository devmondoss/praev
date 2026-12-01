"use client";

import { openOnboarding } from "./onboarding";

/** Vuelve a abrir la introducción desde el pie. */
export function OnboardingLink() {
  return (
    <button type="button" onClick={openOnboarding} className="underline underline-offset-4 hover:text-foreground">
      Cómo funciona
    </button>
  );
}

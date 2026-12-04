"use client";

import { Compass } from "lucide-react";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { createOnboardingStore, ONBOARDING_SLIDES } from "@/lib/onboarding";

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

const store = createOnboardingStore(browserStorage());

/** Abre la orientación y el aviso legal desde los enlaces de ayuda. */
export function openOnboarding() {
  store.open();
}

/** Una sola orientación breve; la interfaz enseña cada tarea cuando llega el momento. */
export function Onboarding() {
  const open = useSyncExternalStore(store.subscribe, store.isOpen, () => false);
  const intro = ONBOARDING_SLIDES[0];

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? store.open() : store.close())}>
      <DialogContent className="max-w-md rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-4">
          <div aria-hidden="true" className="flex size-12 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
            <Compass className="size-6" />
          </div>
          <DialogTitle className="text-xl font-bold leading-tight">{intro.title}</DialogTitle>
          <DialogDescription className="text-sm leading-6">
            Puedes leer preguntas y comprobar resultados sin conectar una wallet. Solo la necesitas si quieres firmar un pronóstico.
          </DialogDescription>
          <div className="rounded-xl border bg-muted p-3">
            <p className="mb-1 text-sm font-semibold">Antes de empezar</p>
            <p className="text-sm leading-5 text-muted-foreground">{intro.body}</p>
          </div>
          <Button onClick={store.close} className="w-full font-semibold">
            Explorar preguntas
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

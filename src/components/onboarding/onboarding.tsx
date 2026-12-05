"use client";

import { CircleCheck, Lock, TrendingUp, type LucideIcon } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { createOnboardingStore, ONBOARDING_SLIDES, type OnboardingSlide } from "@/lib/onboarding";
import { cn } from "@/lib/utils";
import { TRUST_POINTS } from "@/lib/welcome";

const store = createOnboardingStore();
const ICONS: Record<OnboardingSlide["id"], LucideIcon> = { predict: TrendingUp, seal: Lock, resolve: CircleCheck };

/** Abre la introducción desde «¿Cómo funciona?», el «?» o el pie. */
export function openOnboarding() {
  store.open();
}

/** En la portada: muestra la introducción la primera vez. Un enlace directo a una prueba no la abre. */
export function FirstVisit() {
  useEffect(() => store.openIfFirstVisit(), []);
  return null;
}

export function Onboarding() {
  const open = useSyncExternalStore(store.subscribe, store.isOpen, () => false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? store.open() : store.close())}>
      <DialogContent className="max-w-md rounded-2xl p-5 sm:p-6">
        <Slides />
      </DialogContent>
    </Dialog>
  );
}

/** Vive dentro del diálogo: cada apertura empieza en el primer paso. */
function Slides() {
  const [index, setIndex] = useState(0);
  const slide = ONBOARDING_SLIDES[index]!;
  const last = index === ONBOARDING_SLIDES.length - 1;
  const Icon = ICONS[slide.id];

  return (
    <div className="flex flex-col gap-4">
      <div aria-hidden="true" className="flex h-28 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
        <Icon className="size-12" />
      </div>
      <div className="flex min-h-32 flex-col gap-2">
        <DialogTitle className="text-xl font-bold leading-tight">{slide.title}</DialogTitle>
        <DialogDescription className="text-sm leading-6">{slide.body}</DialogDescription>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="sr-only" aria-live="polite">
          Paso {index + 1} de {ONBOARDING_SLIDES.length}
        </span>
        <span aria-hidden="true" className="flex gap-1.5">
          {ONBOARDING_SLIDES.map((s, i) => (
            <span key={s.id} className={cn("h-1.5 rounded-full transition-all", i === index ? "w-6 bg-link" : "w-1.5 bg-border")} />
          ))}
        </span>
        <span className="text-xs font-semibold text-muted-foreground">{TRUST_POINTS[0]}</span>
      </div>
      <div className="flex gap-2">
        {last ? null : (
          <Button variant="outline" onClick={store.close}>
            Saltar
          </Button>
        )}
        <Button autoFocus onClick={() => (last ? store.close() : setIndex(index + 1))} className="flex-1 font-semibold">
          {last ? "Ver preguntas" : "Siguiente"}
        </Button>
      </div>
    </div>
  );
}

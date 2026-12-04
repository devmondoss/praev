"use client";

import { ChevronLeft, ChevronRight, Lock, Radar, ShieldCheck, TriangleAlert, type LucideIcon } from "lucide-react";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { createOnboardingStore, ONBOARDING_SLIDES, type OnboardingSlide } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // Almacenamiento bloqueado: el almacén recuerda el cierre en memoria.
  }
}

// Un único almacén por pestaña, creado al cargar el módulo en el navegador.
const store = createOnboardingStore(browserStorage());

/** Abre la introducción a pedido (enlace «Cómo funciona» del pie). */
export function openOnboarding() {
  store.open();
}

const ICONS: Record<OnboardingSlide["id"], LucideIcon> = {
  radar: Radar,
  seal: Lock,
  resolve: ShieldCheck,
  ready: TriangleAlert,
};

function Slides({ onDone }: { onDone: () => void }) {
  const track = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const last = ONBOARDING_SLIDES.length - 1;

  const goTo = useCallback((next: number) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: next * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  }, []);

  return (
    <div className="flex flex-col" role="group" aria-roledescription="carrusel" aria-label="Introducción a praev">
      <div className="flex items-center justify-between border-b pl-5 pr-2">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          <span aria-hidden="true" className="text-link">
            {"// "}
          </span>
          Paso {String(index + 1).padStart(2, "0")} / {String(ONBOARDING_SLIDES.length).padStart(2, "0")}
        </p>
        <ol className="flex items-center" aria-label="Pasos">
          {ONBOARDING_SLIDES.map((slide, i) => (
            <li key={slide.id}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Ir al paso ${i + 1}`}
                aria-current={i === index ? "step" : undefined}
                className="flex size-11 items-center justify-center"
              >
                <span className={cn("block h-1.5 transition-all", i === index ? "w-5 bg-link" : "w-1.5 bg-border")} />
              </button>
            </li>
          ))}
        </ol>
      </div>

      {/* Deslizar con el dedo o con los botones: scroll-snap nativo. */}
      <ul
        ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {ONBOARDING_SLIDES.map((slide, i) => {
          const Icon = ICONS[slide.id];
          const warn = slide.id === "ready";
          return (
            <li
              key={slide.id}
              role="group"
              aria-roledescription="paso"
              aria-label={`${i + 1} de ${ONBOARDING_SLIDES.length}`}
              className="flex w-full shrink-0 snap-center flex-col gap-4 p-5"
            >
              <div
                className={cn(
                  "flex h-28 items-center justify-center border",
                  warn ? "border-warning/50 bg-warning-soft text-warning" : "bg-muted text-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-10" strokeWidth={1.5} />
              </div>
              {i === 0 ? (
                <DialogTitle className="text-xl leading-tight">{slide.title}</DialogTitle>
              ) : (
                <h2 className="font-heading text-xl font-bold leading-tight">{slide.title}</h2>
              )}
              <p className="text-sm leading-6 text-muted-foreground">{slide.body}</p>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between gap-2 border-t p-3">
        <div className="flex w-full items-center justify-between gap-2">
          {index > 0 ? (
            <Button variant="outline" size="icon" onClick={() => goTo(index - 1)}>
              <ChevronLeft aria-hidden="true" />
              <span className="sr-only">Paso anterior</span>
            </Button>
          ) : (
            <Button variant="ghost" onClick={onDone} className="uppercase tracking-wider text-muted-foreground">
              Omitir
            </Button>
          )}
          {index < last ? (
            <Button onClick={() => goTo(index + 1)} className="font-bold uppercase tracking-wider">
              Siguiente
              <ChevronRight aria-hidden="true" />
            </Button>
          ) : (
            <Button onClick={onDone} className="font-bold uppercase tracking-wider">
              Entendido
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Diálogo de bienvenida: carrusel de instrucciones y aviso legal, solo la primera vez. */
export function Onboarding() {
  // En el servidor siempre cerrado: sin parpadeo ni desajuste de hidratación.
  const open = useSyncExternalStore(store.subscribe, store.isOpen, () => false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? store.open() : store.close())}>
      <DialogContent>
        <DialogDescription className="sr-only">
          Cómo funciona praev y un aviso: no es una casa de apuestas ni reemplaza comunicados oficiales.
        </DialogDescription>
        <Slides onDone={store.close} />
      </DialogContent>
    </Dialog>
  );
}

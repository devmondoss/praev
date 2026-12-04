"use client";

import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Coins, Wallet, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { useWallet, walletSession } from "@/components/wallet/use-wallet";
import { guideSteps, nextStep, type GuideStep } from "@/lib/guide";
import { cn } from "@/lib/utils";

import { getGuideSnapshot, getServerGuideSnapshot, guideStore, subscribeGuide } from "./guide-store";

type Target = { id: string };

/**
 * Tarjeta «Primeros pasos» del Radar: enseña UNA sola tarea (la siguiente), corta, con su botón
 * o su enlace al lugar donde se hace. Conectar y fondear se detectan solos (la sesión recupera la
 * wallet y lee la red), así que quien ya usó praev salta directo a sellar. Cerrada es una fila de
 * 44 px con el paso actual; al tocarla muestra la tarea y la lista completa. Se puede ocultar y se
 * reabre desde el pie.
 */
export function GettingStarted({ practice, verify }: { practice: Target | null; verify: Target | null }) {
  const snapshot = useSyncExternalStore(subscribeGuide, getGuideSnapshot, getServerGuideSnapshot);
  const wallet = useWallet();
  const [expanded, setExpanded] = useState(false);

  // El enlace «Primeros pasos» del pie llega con el ancla: la guía se abre sola.
  useEffect(() => {
    const open = () => {
      if (window.location.hash === "#primeros-pasos") setExpanded(true);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  if (!snapshot || snapshot.flags.dismissed) return null;

  const steps = guideSteps({
    address: wallet.address,
    funding: wallet.funding,
    flags: snapshot.flags,
    sealedAddresses: snapshot.sealedAddresses,
    practice,
    verify,
  });
  const next = nextStep(steps);
  const done = steps.filter((step) => step.done).length;

  const total = steps.length;

  return (
    <section id="primeros-pasos" aria-labelledby="guia-titulo" className="scroll-mt-20 border bg-card">
      {/* Cerrada es una sola fila: la primera pantalla es de las preguntas, no de la guía. */}
      <div className="flex items-stretch">
        <h2 id="guia-titulo" className="min-w-0 flex-1 text-[11px] font-bold uppercase tracking-widest">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-controls="guia-cuerpo"
            className="flex min-h-11 w-full items-center gap-2 px-3 text-left"
          >
            <span aria-hidden="true" className="text-link">
              {"//"}
            </span>
            <span className="sr-only">Primeros pasos: </span>
            <span className="shrink-0">{next ? `Paso ${steps.indexOf(next) + 1}/${total}` : "Listo"}</span>
            <span className="min-w-0 flex-1 truncate text-xs font-normal normal-case tracking-normal text-muted-foreground">
              {next ? next.title : "Recorrido completo"}
            </span>
            <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")} />
          </button>
        </h2>
        <Button variant="ghost" size="icon" onClick={() => guideStore.update({ dismissed: true })} className="text-muted-foreground">
          <X aria-hidden="true" />
          <span className="sr-only">Ocultar los primeros pasos</span>
        </Button>
      </div>

      <div role="progressbar" aria-label="Progreso de la guía" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} className="flex gap-px bg-border">
        {steps.map((step) => (
          <span key={step.id} className={cn("h-1 flex-1", step.done ? "bg-link" : "bg-muted")} />
        ))}
      </div>

      {expanded ? (
        <div id="guia-cuerpo">
          <div aria-live="polite" className="flex flex-col gap-3 p-3">
            {next ? (
              <>
                <div className="flex flex-col gap-1">
                  <h3 className="text-base font-bold leading-tight">
                    <span className="text-muted-foreground">{steps.indexOf(next) + 1}. </span>
                    {next.title}
                  </h3>
                  <p className="text-[13px] leading-5 text-muted-foreground">{next.hint}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StepActions step={next} />
                </div>
                {next.id === "wallet" && wallet.error ? (
                  <p role="alert" className="border border-destructive/50 p-2 text-xs leading-5 text-destructive">
                    {wallet.error}
                  </p>
                ) : null}
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] leading-5 text-muted-foreground">
                  <span className="font-bold text-foreground">Recorrido completo.</span> Vuelve al cierre para ver cómo se resuelve y tu puntaje.
                </p>
                <Button variant="outline" size="sm" onClick={() => guideStore.update({ dismissed: true })}>
                  Ocultar
                </Button>
              </div>
            )}
          </div>
          <ol className="flex flex-col divide-y border-t">
            {steps.map((step, index) => (
              <StepRow key={step.id} step={step} index={index} current={step === next} />
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}

function StepActions({ step }: { step: GuideStep }) {
  const wallet = useWallet();

  if (step.id === "wallet") {
    return (
      <Button onClick={() => void walletSession.connect()} disabled={wallet.connecting} className="font-bold uppercase tracking-wider">
        <Wallet aria-hidden="true" />
        {wallet.connecting ? "Conectando…" : step.cta}
      </Button>
    );
  }

  if (step.id === "fund") {
    return (
      <>
        <Button onClick={() => void walletSession.requestFunds()} disabled={wallet.fundingBusy} className="font-bold uppercase tracking-wider">
          <Coins aria-hidden="true" />
          {wallet.fundingBusy ? "Pidiendo…" : step.cta}
        </Button>
        {/* Si Horizon no responde no sabemos el saldo: dejamos seguir a quien ya tiene XLM. */}
        {wallet.funding.state === "unknown" && !wallet.fundingBusy ? (
          <Button variant="outline" onClick={() => guideStore.update({ funded: true })}>
            Ya tengo XLM
          </Button>
        ) : null}
      </>
    );
  }

  return (
    <Button asChild className="font-bold uppercase tracking-wider">
      <Link href={step.href ?? "/"} onClick={step.id === "verify" ? () => guideStore.update({ verified: true }) : undefined}>
        {step.cta}
        <ArrowRight aria-hidden="true" />
      </Link>
    </Button>
  );
}

function StepRow({ step, index, current }: { step: GuideStep; index: number; current: boolean }) {
  return (
    <li className={cn("flex items-start gap-3 px-3 py-2.5", current && "bg-muted")}>
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center border text-[11px] font-bold",
          step.done ? "border-link bg-link text-background" : "text-muted-foreground",
        )}
      >
        {step.done ? <Check className="size-3.5" /> : index + 1}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-sm font-semibold">
          {step.title}
          <span className="sr-only">{step.done ? " (hecho)" : current ? " (siguiente)" : " (pendiente)"}</span>
        </p>
        <p className="text-xs leading-5 text-muted-foreground">{step.hint}</p>
      </div>
    </li>
  );
}

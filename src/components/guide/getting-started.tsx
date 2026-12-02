"use client";

import Link from "next/link";
import { ArrowRight, Check, ExternalLink, Wallet, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { useWallet, walletSession } from "@/components/wallet/use-wallet";
import { guideSteps, nextStep, type GuideStep } from "@/lib/guide";
import { cn } from "@/lib/utils";

import { getGuideSnapshot, getServerGuideSnapshot, guideStore, subscribeGuide } from "./guide-store";

type Target = { id: string };

/**
 * Tarjeta «Primeros pasos» del Radar: enseña UNA sola tarea (la siguiente), con
 * su botón y un enlace directo al lugar donde se hace. La lista completa se
 * despliega a pedido. Se puede ocultar y se reabre desde el pie.
 */
export function GettingStarted({ practice, verify }: { practice: Target | null; verify: Target | null }) {
  const snapshot = useSyncExternalStore(subscribeGuide, getGuideSnapshot, getServerGuideSnapshot);
  const wallet = useWallet();
  const [expanded, setExpanded] = useState(false);

  if (!snapshot || snapshot.flags.dismissed) return null;

  const steps = guideSteps({
    address: wallet.address,
    flags: snapshot.flags,
    sealedAddresses: snapshot.sealedAddresses,
    practice,
    verify,
  });
  const next = nextStep(steps);
  const done = steps.filter((step) => step.done).length;

  return (
    <section id="primeros-pasos" aria-labelledby="guia-titulo" className="scroll-mt-20 border bg-card">
      <div className="flex items-center justify-between gap-3 border-b py-1 pl-4 pr-1">
        <h2 id="guia-titulo" className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
          <span aria-hidden="true" className="text-link">
            {"//"}
          </span>
          Primeros pasos
          <span className="font-normal text-muted-foreground">
            {done}/{steps.length}
          </span>
        </h2>
        <Button variant="ghost" size="sm" onClick={() => guideStore.update({ dismissed: true })} className="text-xs text-muted-foreground">
          <X aria-hidden="true" /> Ocultar
        </Button>
      </div>

      <div role="progressbar" aria-label="Progreso de la guía" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} className="flex gap-px bg-border">
        {steps.map((step) => (
          <span key={step.id} className={cn("h-1 flex-1", step.done ? "bg-link" : "bg-muted")} />
        ))}
      </div>

      <div aria-live="polite" className="flex flex-col gap-3 p-4">
        {next ? (
          <>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Siguiente · paso {steps.indexOf(next) + 1} de {steps.length}
            </p>
            <h3 className="text-lg font-bold leading-tight">{next.title}</h3>
            <p className="max-w-prose text-sm leading-6 text-muted-foreground">{next.hint}</p>
            <StepActions step={next} />
            {next.id === "wallet" && wallet.error ? (
              <p role="alert" className="border border-destructive/50 p-3 text-xs leading-5 text-destructive">
                {wallet.error}
              </p>
            ) : null}
          </>
        ) : (
          <>
            <h3 className="text-lg font-bold leading-tight">Recorrido completo</h3>
            <p className="max-w-prose text-sm leading-6 text-muted-foreground">
              Ya conectaste, sellaste y verificaste. Cuando cierre tu pregunta, vuelve para ver cómo se resuelve y qué puntaje obtienes.
            </p>
            <Button variant="outline" className="w-fit" onClick={() => guideStore.update({ dismissed: true })}>
              Ocultar la guía
            </Button>
          </>
        )}
      </div>

      <div className="border-t">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls="guia-lista"
          className="w-full px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {expanded ? "Ocultar los pasos" : `Ver los ${steps.length} pasos`}
        </button>
        {expanded ? (
          <ol id="guia-lista" className="flex flex-col divide-y border-t">
            {steps.map((step, index) => (
              <StepRow key={step.id} step={step} index={index} current={step === next} />
            ))}
          </ol>
        ) : null}
      </div>
    </section>
  );
}

function StepActions({ step }: { step: GuideStep }) {
  const wallet = useWallet();

  if (step.id === "wallet") {
    return (
      <Button onClick={() => void walletSession.connect()} disabled={wallet.connecting} className="w-fit font-bold uppercase tracking-wider">
        <Wallet aria-hidden="true" />
        {wallet.connecting ? "Conectando…" : step.cta}
      </Button>
    );
  }

  if (step.id === "fund") {
    return (
      <div className="flex flex-wrap gap-2">
        {step.href ? (
          <Button asChild className="font-bold uppercase tracking-wider">
            <a href={step.href} target="_blank" rel="noopener noreferrer" onClick={() => guideStore.update({ funded: true })}>
              <ExternalLink aria-hidden="true" />
              {step.cta}
              <span className="sr-only"> (se abre en otra pestaña; vuelve aquí al terminar)</span>
            </a>
          </Button>
        ) : null}
        <Button variant="outline" onClick={() => guideStore.update({ funded: true })}>
          Ya tengo XLM
        </Button>
      </div>
    );
  }

  return (
    <Button asChild className="w-fit font-bold uppercase tracking-wider">
      <Link href={step.href ?? "/"} onClick={step.id === "verify" ? () => guideStore.update({ verified: true }) : undefined}>
        {step.cta}
        <ArrowRight aria-hidden="true" />
      </Link>
    </Button>
  );
}

function StepRow({ step, index, current }: { step: GuideStep; index: number; current: boolean }) {
  return (
    <li className={cn("flex items-start gap-3 px-4 py-3", current && "bg-muted")}>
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

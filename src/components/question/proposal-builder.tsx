"use client";

import { ArrowLeft, PencilLine } from "lucide-react";
import { useState } from "react";

import { ProposalForm } from "@/components/question/proposal-form";
import { eventStyle, TONE_CLASS } from "@/lib/category-style";
import {
  defaultChoice,
  PROPOSAL_TEMPLATES,
  REVIEW_OPTIONS,
  templateValues,
  type ProposalTemplate,
  type TemplateChoice,
  WHEN_OPTIONS,
} from "@/lib/proposal-templates";
import { cn } from "@/lib/utils";

const nowSeconds = () => Math.floor(Date.now() / 1000);

type Step = { kind: "topics" } | { kind: "custom" } | { kind: "template"; template: ProposalTemplate; choice: TemplateChoice; now: number };

/** Primero se elige el tema; después, con botones, se completa la pregunta. Escribir es opcional. */
export function ProposalBuilder() {
  const [step, setStep] = useState<Step>({ kind: "topics" });

  if (step.kind === "topics") {
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">¿Sobre qué quieres preguntar?</h2>
        <div className="grid grid-cols-2 gap-3">
          {PROPOSAL_TEMPLATES.map((template) => {
            const { tone, icon: Icon } = eventStyle(template.category, template.subcategory);
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => setStep({ kind: "template", template, choice: defaultChoice(template), now: nowSeconds() })}
                className="flex min-h-28 flex-col items-start justify-between gap-3 rounded-xl border bg-card p-3 text-left hover:border-foreground"
              >
                <span aria-hidden="true" className={cn("flex size-10 items-center justify-center rounded-lg", TONE_CLASS[tone])}>
                  <Icon className="size-5" />
                </span>
                <span className="text-sm font-semibold">{template.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setStep({ kind: "custom" })}
            className="flex min-h-28 flex-col items-start justify-between gap-3 rounded-xl border border-dashed p-3 text-left hover:border-foreground"
          >
            <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <PencilLine className="size-5" />
            </span>
            <span className="text-sm font-semibold">Otro tema</span>
          </button>
        </div>
      </div>
    );
  }

  const back = (
    <button type="button" onClick={() => setStep({ kind: "topics" })} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
      <ArrowLeft aria-hidden="true" className="size-4" />
      Cambiar de tema
    </button>
  );

  if (step.kind === "custom") {
    return (
      <div className="flex flex-col gap-3">
        {back}
        <ProposalForm />
      </div>
    );
  }

  const { template, choice, now } = step;
  const values = templateValues(template, choice, now);
  const pick = (patch: Partial<TemplateChoice>) => setStep({ ...step, choice: { ...choice, ...patch } });

  return (
    <div className="flex flex-col gap-5">
      {back}
      <Chips legend="¿Para cuándo?" name="when" value={choice.when} options={WHEN_OPTIONS} onChange={(when) => pick({ when })} />
      {template.levels ? <Chips legend="¿Cuánta lluvia?" name="level" value={choice.level} options={template.levels} onChange={(level) => pick({ level })} /> : null}
      <Chips legend="¿Para qué te sirve saberlo?" name="use" value={choice.use} options={template.uses} onChange={(use) => pick({ use })} />
      <Chips legend="¿Desde qué probabilidad actuarías?" name="review" value={choice.review} options={REVIEW_OPTIONS} onChange={(review) => pick({ review })} />
      <div aria-live="polite" className="flex flex-col gap-1 rounded-xl border-2 border-foreground bg-card p-4">
        <p className="text-xs font-semibold text-muted-foreground">Tu pregunta</p>
        <p className="text-lg font-bold leading-snug">{values.question}</p>
        <p className="text-xs text-muted-foreground">Se comprobaría con: {values.sourceSuggestion}</p>
      </div>
      {/* La clave reinicia el formulario cuando cambia una elección. */}
      <ProposalForm key={`${template.id}:${choice.when}:${choice.use}:${choice.level}:${choice.review}`} preset={values} />
    </div>
  );
}

function Chips({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onChange: (id: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.id}
            className="flex min-h-11 cursor-pointer items-center rounded-full border bg-card px-4 text-sm font-medium has-[:checked]:border-foreground has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:focus-visible]:ring-2"
          >
            <input type="radio" name={name} className="sr-only" checked={value === option.id} onChange={() => onChange(option.id)} />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

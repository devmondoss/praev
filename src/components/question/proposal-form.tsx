"use client";

import { Wallet } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sealProposal } from "@/domain/questions/proposal";
import { CATEGORIES } from "@/domain/questions/categories";
import { shortAddress } from "@/lib/question-view";
import { buildProposal, enabledCategoryIds, enabledSubcategories, type ProposalValues } from "@/lib/proposal-form";
import { signText } from "@/lib/wallet";
import { useWallet, walletSession } from "@/components/wallet/use-wallet";
import { cn } from "@/lib/utils";

type Phase = "idle" | "signing" | "sending" | "done";

/** Hora actual en segundos (fuera del render: la propuesta lleva la hora del navegador para evitar repeticiones). */
const nowSeconds = () => Math.floor(Date.now() / 1000);

/** `preset`: pregunta ya armada con botones; los campos quedan plegados para quien quiera ajustarlos. */
export function ProposalForm({ preset }: { preset?: ProposalValues } = {}) {
  const uid = useId();
  const categories = enabledCategoryIds();
  const { address, connecting } = useWallet();
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [sentId, setSentId] = useState<string | null>(null);
  const [values, setValues] = useState<ProposalValues>(preset ?? {
    category: categories[0] ?? "",
    subcategory: categories[0] ? (enabledSubcategories(categories[0])[0]?.id ?? "") : "",
    country: "PE",
    region: "",
    question: "",
    decisionContext: "",
    beneficiary: "",
    sourceSuggestion: "",
    referencePercent: "",
    decideBy: "",
  });
  const patch = (p: Partial<ProposalValues>) => setValues((v) => ({ ...v, ...p }));
  const busy = phase === "signing" || phase === "sending";

  async function connect() {
    setMessage(null);
    const ok = await walletSession.connect();
    if (!ok) setMessage(walletSession.getSnapshot().error ?? "No se pudo conectar la wallet.");
  }

  async function send() {
    if (!address) return;
    setMessage(null);
    setErrors([]);
    const built = buildProposal(values, address, nowSeconds());
    if (!built.ok) return setErrors(built.errors);

    setPhase("signing");
    try {
      const { message: text } = await sealProposal(built.proposal);
      const signature = await signText(text, address);
      setPhase("sending");
      const response = await fetch("/api/v1/proposals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ proposal: built.proposal, signature }),
        cache: "no-store",
      });
      const body = (await response.json()) as { id?: string; error?: { message?: string } };
      if (!response.ok || !body.id) throw new Error(body.error?.message ?? "No se pudo enviar la propuesta.");
      setSentId(body.id);
      setPhase("done");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo enviar la propuesta.");
      setPhase("idle");
    }
  }

  if (phase === "done" && sentId) {
    return (
      <div className="flex flex-col gap-2 border bg-primary p-4 text-primary-foreground">
        <p className="font-heading text-xl font-bold">Pregunta enviada.</p>
        <p className="text-sm leading-5 opacity-90">
          El equipo revisará tu propuesta. Si se acepta, se publicará con una regla y una fuente oficial. No se movió dinero.
        </p>
        <p className="break-all font-mono text-[11px] opacity-80">id {sentId}</p>
      </div>
    );
  }

  const subs = values.category ? enabledSubcategories(values.category) : [];

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <Fields folded={preset !== undefined}>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">1. La pregunta</h2>
        <p className="text-sm text-muted-foreground">Empieza por el tema, el lugar y una pregunta que pueda responderse con SÍ o NO.</p>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Tema</legend>
        <div className="grid grid-cols-2 gap-px border bg-border">
          {categories.map((id) => (
            <label key={id} className="flex min-h-11 cursor-pointer items-center justify-center bg-background px-2 text-center text-xs font-bold has-[:checked]:bg-primary has-[:checked]:text-primary-foreground">
              <input
                type="radio"
                name={`${uid}-cat`}
                className="sr-only"
                checked={values.category === id}
                onChange={() => patch({ category: id, subcategory: enabledSubcategories(id)[0]?.id ?? "" })}
              />
              {CATEGORIES[id].label}
            </label>
          ))}
        </div>
        {subs.length > 1 ? (
          <div className="grid grid-cols-2 gap-px border bg-border sm:grid-cols-3">
            {subs.map((s) => (
              <label key={s.id} className="flex min-h-11 cursor-pointer items-center justify-center bg-background px-2 text-center text-xs font-semibold has-[:checked]:bg-secondary has-[:checked]:text-secondary-foreground">
                <input type="radio" name={`${uid}-sub`} className="sr-only" checked={values.subcategory === s.id} onChange={() => patch({ subcategory: s.id })} />
                {s.label}
              </label>
            ))}
          </div>
        ) : null}
      </fieldset>

      <div className="grid grid-cols-[5rem_1fr] gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-co`} className="text-sm font-medium">País (código de 2 letras)</Label>
          <Input id={`${uid}-co`} maxLength={2} value={values.country} onChange={(e) => patch({ country: e.target.value.toUpperCase() })} className="h-11 uppercase" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-re`} className="text-sm font-medium">Región <span className="font-normal text-muted-foreground">· opcional</span></Label>
          <Input id={`${uid}-re`} maxLength={120} value={values.region} onChange={(e) => patch({ region: e.target.value })} className="h-11" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-q`} className="text-sm font-medium">Tu pregunta</Label>
        <Textarea id={`${uid}-q`} rows={2} maxLength={200} value={values.question} onChange={(e) => patch({ question: e.target.value })} placeholder="¿El tipo de cambio del BCRP del 10 dic será mayor que 3,500?" />
      </div>

      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">2. La decisión</h2>
        <p className="text-sm text-muted-foreground">Explica qué cambiarías según la respuesta y a quién le importa.</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-d`} className="text-sm font-medium">¿Qué harías según la respuesta?</Label>
        <Textarea id={`${uid}-d`} rows={3} maxLength={500} value={values.decisionContext} onChange={(e) => patch({ decisionContext: e.target.value })} placeholder="Decidir si compro dólares antes del pago a mi proveedor o espero." />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-b`} className="text-sm font-medium">¿A quién afecta?</Label>
        <Input id={`${uid}-b`} maxLength={120} value={values.beneficiary} onChange={(e) => patch({ beneficiary: e.target.value })} className="h-11" placeholder="Importadores con pagos en dólares" />
      </div>

      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">3. Cómo se comprueba</h2>
        <p className="text-sm text-muted-foreground">Sugiere una fuente pública y una fecha que todavía sirva para decidir.</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-s`} className="text-sm font-medium">¿Dónde se puede comprobar?</Label>
        <Input id={`${uid}-s`} maxLength={300} value={values.sourceSuggestion} onChange={(e) => patch({ sourceSuggestion: e.target.value })} className="h-11" placeholder="BCRP, SENAMHI u otra fuente oficial" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-r`} className="text-sm font-medium">Probabilidad mínima para revisar (%)</Label>
          <Input id={`${uid}-r`} inputMode="decimal" value={values.referencePercent} onChange={(e) => patch({ referencePercent: e.target.value })} className="h-11" placeholder="55" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-f`} className="text-sm font-medium">¿Hasta cuándo te sirve decidir?</Label>
          <Input id={`${uid}-f`} type="date" value={values.decideBy} onChange={(e) => patch({ decideBy: e.target.value })} className="h-11" />
        </div>
      </div>
      <p className="rounded-lg border bg-muted p-3 text-sm leading-5 text-muted-foreground">
        El porcentaje marca cuándo revisarías tu decisión (por ejemplo, 55 %). La propuesta será pública: no incluyas datos personales ni montos reales.
      </p>

      </Fields>

      <div aria-live="polite" className="flex flex-col gap-2">
        {busy ? <p className="border bg-muted p-3 text-xs">{phase === "signing" ? "Firma el mensaje en tu wallet (no se envía ninguna transacción)." : "Enviando la propuesta…"}</p> : null}
        {message ? <p className="border border-destructive/50 p-3 text-xs text-destructive">{message}</p> : null}
        {errors.length > 0 ? (
          <ul className="list-inside list-disc border border-destructive/50 p-3 text-xs text-destructive">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : null}
      </div>

      {address ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            Wallet <span className="font-semibold text-foreground">{shortAddress(address)}</span> · Testnet
          </p>
          <Button type="submit" size="lg" disabled={busy} className={cn("font-semibold")}>
            Firmar y enviar propuesta
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">Para enviar, tu wallet firma el mensaje. No es una transacción ni un pago.</p>
          <Button type="button" size="lg" disabled={connecting} onClick={() => void connect()} className="font-semibold">
          <Wallet aria-hidden="true" /> {connecting ? "Conectando…" : "Conectar wallet"}
          </Button>
        </div>
      )}
    </form>
  );
}

function Fields({ folded, children }: { folded: boolean; children: ReactNode }) {
  if (!folded) return <div className="flex flex-col gap-6">{children}</div>;
  return (
    <details className="rounded-xl border bg-card">
      <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold">Ajustar el texto a mano</summary>
      <div className="flex flex-col gap-6 border-t p-4">{children}</div>
    </details>
  );
}

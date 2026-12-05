"use client";

import { Wallet } from "lucide-react";
import { useId, useState } from "react";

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

export function ProposalForm() {
  const uid = useId();
  const categories = enabledCategoryIds();
  const { address, connecting } = useWallet();
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [sentId, setSentId] = useState<string | null>(null);
  const [values, setValues] = useState<ProposalValues>({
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
        <p className="font-heading text-xl font-bold">Propuesta enviada.</p>
        <p className="text-xs leading-5 opacity-90">
          Quedó firmada con tu cuenta ({address ? shortAddress(address) : ""}). El curador la revisa: si la acepta, la publica como pregunta con su fuente oficial y su ancla. No se movió dinero.
        </p>
        <p className="break-all font-mono text-[11px] opacity-80">id {sentId}</p>
      </div>
    );
  }

  const subs = values.category ? enabledSubcategories(values.category) : [];

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-xs font-semibold uppercase tracking-wider">Categoría</legend>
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
          <Label htmlFor={`${uid}-co`} className="text-xs font-semibold uppercase tracking-wider">País</Label>
          <Input id={`${uid}-co`} maxLength={2} value={values.country} onChange={(e) => patch({ country: e.target.value.toUpperCase() })} className="h-11 uppercase" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-re`} className="text-xs font-semibold uppercase tracking-wider">Región <span className="font-normal normal-case text-muted-foreground">· opcional</span></Label>
          <Input id={`${uid}-re`} maxLength={120} value={values.region} onChange={(e) => patch({ region: e.target.value })} className="h-11" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-q`} className="text-xs font-semibold uppercase tracking-wider">Tu pregunta</Label>
        <Textarea id={`${uid}-q`} rows={2} maxLength={200} value={values.question} onChange={(e) => patch({ question: e.target.value })} placeholder="¿El tipo de cambio del BCRP del 10 dic será mayor que 3,500?" />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-d`} className="text-xs font-semibold uppercase tracking-wider">¿Qué decisión informa?</Label>
        <Textarea id={`${uid}-d`} rows={3} maxLength={500} value={values.decisionContext} onChange={(e) => patch({ decisionContext: e.target.value })} placeholder="Decidir si compro dólares antes del pago a mi proveedor o espero." />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-b`} className="text-xs font-semibold uppercase tracking-wider">¿A quién afecta?</Label>
        <Input id={`${uid}-b`} maxLength={120} value={values.beneficiary} onChange={(e) => patch({ beneficiary: e.target.value })} className="h-11" placeholder="Importadores con pagos en dólares" />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-s`} className="text-xs font-semibold uppercase tracking-wider">Fuente oficial sugerida</Label>
        <Input id={`${uid}-s`} maxLength={300} value={values.sourceSuggestion} onChange={(e) => patch({ sourceSuggestion: e.target.value })} className="h-11" placeholder="BCRP, serie PD04638PD" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-r`} className="text-xs font-semibold uppercase tracking-wider">Umbral de referencia (%)</Label>
          <Input id={`${uid}-r`} inputMode="decimal" value={values.referencePercent} onChange={(e) => patch({ referencePercent: e.target.value })} className="h-11" placeholder="55" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-f`} className="text-xs font-semibold uppercase tracking-wider">Decidir antes de</Label>
          <Input id={`${uid}-f`} type="date" value={values.decideBy} onChange={(e) => patch({ decideBy: e.target.value })} className="h-11" />
        </div>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        El umbral de referencia es la razón coste de actuar / pérdida evitable, en porcentaje (p. ej. 55). Nunca escribas montos, correos ni teléfonos: la propuesta será pública y el servidor los rechaza.
      </p>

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
          <Button type="submit" size="lg" disabled={busy} className={cn("font-bold uppercase tracking-wider")}>
            Firmar y enviar propuesta
          </Button>
        </div>
      ) : (
        <Button type="button" size="lg" disabled={connecting} onClick={() => void connect()} className="font-bold uppercase tracking-wider">
          <Wallet aria-hidden="true" /> {connecting ? "Conectando…" : "Conectar wallet"}
        </Button>
      )}
    </form>
  );
}

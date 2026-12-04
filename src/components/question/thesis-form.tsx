"use client";

import { ArrowLeft, ArrowRight, Check, Coins, Download, LogOut, Pencil, Plus, Wallet, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { generateSalt, type ThesisPayload } from "@/domain/forecasts/thesis";
import { explorerTxUrl } from "@/lib/stellar/deployment";
import { receiptFileName, shortAddress } from "@/lib/question-view";
import { bpsToPercent, buildThesis, completeness, FORM_STEPS, type FormValues, nextSeq, percentToBps, stepMissing, stepReachable } from "@/lib/thesis-form";
import { signXdr, WalletError } from "@/lib/wallet";
import { RECEIPTS_KEY } from "@/lib/receipts";
import { useWallet, walletSession } from "@/components/wallet/use-wallet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { SectionRule } from "./stat-grid";

type Phase = "idle" | "preparing" | "signing" | "submitting" | "confirming" | "confirmed" | "failed";

type ApiErrorBody = { error?: { code?: string; message?: string } };

const PHASE_TEXT: Record<Phase, string> = {
  idle: "",
  preparing: "Preparando la transacción…",
  signing: "Firma en tu wallet. Revisa la red (Testnet), el contrato y la acción.",
  submitting: "Enviando a Stellar…",
  confirming: "Esperando la confirmación de la red…",
  confirmed: "Confirmado en Stellar testnet.",
  failed: "",
};

async function api<T>(path: string, init?: RequestInit): Promise<{ ok: true; status: number; body: T } | { ok: false; code: string; message: string }> {
  try {
    const response = await fetch(path, { ...init, cache: "no-store" });
    const body = (await response.json()) as T & ApiErrorBody;
    if (!response.ok) return { ok: false, code: body.error?.code ?? "ERROR", message: body.error?.message ?? "Error inesperado." };
    return { ok: true, status: response.status, body };
  } catch {
    return { ok: false, code: "NETWORK", message: "No se pudo conectar con praev. Revisa tu conexión." };
  }
}

/** Corte de información: un minuto atrás, para no adelantarse al reloj del servidor. */
const cutoffNow = () => Math.floor(Date.now() / 1000) - 60;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Descarga el recibo de sellado: con él la persona puede revelar su tesis aunque praev falle. */
function downloadReceipt(thesis: ThesisPayload, txHash: string) {
  const blob = new Blob([JSON.stringify({ receipt: "praev.receipt.v1", txHash, thesis }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = receiptFileName(thesis.questionId, thesis.seq);
  a.click();
  URL.revokeObjectURL(url);
}

/** Copia local del recibo (por si se cierra la pestaña antes de descargarlo). */
function keepReceipt(thesis: ThesisPayload, txHash: string) {
  try {
    const all = JSON.parse(localStorage.getItem(RECEIPTS_KEY) ?? "{}") as Record<string, unknown>;
    all[txHash] = thesis;
    localStorage.setItem(RECEIPTS_KEY, JSON.stringify(all));
  } catch {
    // Sin almacenamiento: queda la descarga.
  }
}

export function ThesisForm({
  questionId,
  closesAt,
  anchorBps,
  curator,
  resolver,
  demo,
}: {
  questionId: string;
  closesAt: number;
  anchorBps: number | null;
  curator: string;
  resolver: string;
  demo: boolean;
}) {
  const router = useRouter();
  const uid = useId();
  const { address, connecting, funding, fundingBusy } = useWallet();
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [receipt, setReceipt] = useState<{ thesis: ThesisPayload; txHash: string } | null>(null);
  const [values, setValues] = useState<FormValues>({
    probability: "50",
    anchor: anchorBps === null ? "" : bpsToPercent(anchorBps),
    factors: [{ label: "", direction: "up" }],
    evidence: [],
    changeMyMind: "",
    note: "",
  });
  const [step, setStep] = useState(0);
  const busy = !["idle", "failed"].includes(phase) && phase !== "confirmed";
  const progress = completeness(values);
  const mounted = useRef(true);
  useEffect(() => () => void (mounted.current = false), []);

  // Al cambiar de fase el foco pasa al título de la fase (lectores de pantalla y teclado); no en la primera carga.
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    stepHeading.current?.focus({ preventScroll: false });
  }, [step]);

  const last = FORM_STEPS.length - 1;
  const missingHere = stepMissing(step, values);
  const goTo = (target: number) => {
    if (target >= 0 && target <= last && stepReachable(target, values)) setStep(target);
  };

  const patch = useCallback((p: Partial<FormValues>) => setValues((v) => ({ ...v, ...p })), []);
  const probabilityBps = percentToBps(values.probability);
  const roleBlocked = address !== null && (address === curator || address === resolver);

  async function connect() {
    setMessage(null);
    const ok = await walletSession.connect();
    if (!ok && mounted.current) setMessage(walletSession.getSnapshot().error ?? "No se pudo conectar la wallet.");
  }

  async function seal() {
    if (!address) return;
    setMessage(null);
    setErrors([]);
    setPhase("preparing");

    // La versión sigue a lo que ya está sellado en la cadena para esta dirección.
    const known = await api<{ items: { address: string; seq: number }[] }>(`/api/v1/questions/${questionId}/forecasts?address=${address}&limit=50`);
    if (!known.ok) return fail(known.message);
    const built = buildThesis(values, {
      questionId,
      forecaster: address,
      seq: nextSeq(known.body.items, address),
      informationCutoff: cutoffNow(),
      salt: generateSalt(),
    });
    if (!built.ok) {
      setErrors(built.errors);
      setPhase("failed");
      return;
    }
    const { thesis } = built;

    const prepared = await api<{ intentId: string; unsignedXdr: string }>("/api/v1/forecasts/prepare", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(thesis),
    });
    if (!prepared.ok) return fail(prepared.message);

    setPhase("signing");
    let signedXdr: string;
    try {
      signedXdr = await signXdr(prepared.body.unsignedXdr, address);
    } catch (error) {
      // Rechazo o fallo de la wallet: el borrador se conserva intacto.
      return fail(error instanceof WalletError ? error.message : "La wallet no pudo firmar.");
    }

    setPhase("submitting");
    const submitted = await api<{ state: string; txHash: string }>("/api/v1/transactions/submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ intentId: prepared.body.intentId, signedXdr }),
    });
    if (!submitted.ok) return fail(submitted.message);
    const { txHash } = submitted.body;
    keepReceipt(thesis, txHash);

    let state = submitted.body.state;
    setPhase("confirming");
    // Sondeo con espera creciente (1, 2, 4, 5 s) hasta ~45 s. NOT_FOUND no es un fallo.
    for (const delay of [1000, 2000, 4000, 5000, 5000, 5000, 5000, 5000, 5000, 5000]) {
      if (state !== "submitted" && state !== "pending") break;
      await wait(delay);
      const status = await api<{ state: string }>(`/api/v1/transactions/${txHash}`);
      if (status.ok) state = status.body.state;
    }
    if (!mounted.current) return;
    if (state === "confirmed") {
      setReceipt({ thesis, txHash });
      setPhase("confirmed");
      router.refresh();
    } else if (state === "failed") {
      fail("La red rechazó la transacción. Tu borrador sigue aquí; puedes intentarlo de nuevo.");
    } else {
      fail(`Sin confirmación todavía. No la repitas: consulta la transacción ${txHash.slice(0, 12)}… en el explorador y recarga en un minuto.`);
    }
  }

  function fail(text: string) {
    if (!mounted.current) return;
    setMessage(text);
    setPhase("failed");
  }

  if (phase === "confirmed" && receipt) {
    return (
      <section aria-labelledby="tu-tesis" className="flex flex-col gap-3">
        <SectionRule id="tu-tesis" title="Tesis sellada" />
        <div className="flex flex-col gap-3 border bg-primary p-4 text-primary-foreground">
          <p className="font-heading text-xl font-bold">Listo: tu tesis quedó sellada.</p>
          <p className="text-xs leading-5 opacity-90">
            Contrato y red: Stellar testnet. Nadie puede verla ni cambiarla hasta el cierre; luego se revela junto a tu dirección ({shortAddress(receipt.thesis.forecaster)}).
          </p>
          <a href={explorerTxUrl(receipt.txHash)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-xs underline underline-offset-4">
            Ver la transacción en el explorador
          </a>
          <Button variant="secondary" onClick={() => downloadReceipt(receipt.thesis, receipt.txHash)} className="w-fit font-bold uppercase tracking-wider">
            <Download aria-hidden="true" /> Descargar recibo
          </Button>
          <p className="text-[11px] leading-4 opacity-80">Guarda el recibo: contiene tu sal y te permite revelar tu tesis aunque praev falle.</p>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="tu-tesis" className="flex flex-col gap-4">
      {/* La pestaña ya dice «Tesis» y las fases dicen «n/3»: el título queda solo para lectores de pantalla. */}
      <h2 id="tu-tesis" className="sr-only">
        Tu tesis, fase {step + 1} de {FORM_STEPS.length}
      </h2>
      {demo ? <p className="border border-warning/50 bg-warning-soft px-3 py-2 text-xs text-warning">Pregunta DEMO · no cuenta en rankings reales.</p> : null}

      <Stepper step={step} values={values} onGo={goTo} />

      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (step < last) {
            if (missingHere.length === 0) goTo(step + 1);
          } else {
            void seal();
          }
        }}
        noValidate
      >
        <div className="flex flex-col gap-1">
          <h3 ref={stepHeading} tabIndex={-1} className="scroll-mt-28 text-lg font-bold leading-tight outline-none">
            <span className="text-muted-foreground">{step + 1}. </span>
            {FORM_STEPS[step].title}
          </h3>
          <p className="text-[13px] leading-5 text-muted-foreground">{FORM_STEPS[step].hint}</p>
        </div>

        {step === 0 ? (
          <div className="flex flex-col gap-3">
            <Label htmlFor={`${uid}-p`} className="sr-only">
              Probabilidad de SÍ (%)
            </Label>
            <div className="flex items-end gap-3">
              <Input
                id={`${uid}-p`}
                inputMode="decimal"
                value={values.probability}
                onChange={(e) => patch({ probability: e.target.value })}
                aria-invalid={probabilityBps === null}
                aria-describedby={`${uid}-p-hint`}
                className="h-14 w-28 text-center text-3xl font-bold"
              />
              <span aria-hidden="true" className="pb-2 text-2xl font-bold text-muted-foreground">
                %
              </span>
              <span className="pb-2.5 text-xs text-muted-foreground">de que sea SÍ</span>
            </div>
            <Slider
              aria-label="Probabilidad de SÍ"
              min={0}
              max={1000}
              step={5}
              value={[probabilityBps === null ? 500 : probabilityBps / 10]}
              onValueChange={([v]) => patch({ probability: bpsToPercent((v ?? 500) * 10) })}
            />
            <div aria-hidden="true" className="flex justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
              <span>0 · seguro NO</span>
              <span>100 · seguro SÍ</span>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Valores rápidos">
              {[10, 25, 50, 75, 90].map((v) => (
                <Button
                  key={v}
                  type="button"
                  variant={percentToBps(values.probability) === v * 100 ? "default" : "outline"}
                  size="sm"
                  onClick={() => patch({ probability: String(v) })}
                  className="min-w-14 flex-1"
                >
                  {v} %
                </Button>
              ))}
            </div>
            <p id={`${uid}-p-hint`} className={cn("text-xs text-destructive", probabilityBps !== null && "sr-only")}>
              {probabilityBps === null ? "Escribe un porcentaje de 0 a 100 (un decimal como máximo)." : "Probabilidad de que la respuesta sea SÍ."}
            </p>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-col gap-5">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-xs font-semibold uppercase tracking-wider">Factores (hasta 3)</legend>
              {values.factors.map((factor, i) => (
                <div key={i} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => patch({ factors: values.factors.map((f, j) => (j === i ? { ...f, direction: f.direction === "up" ? "down" : "up" } : f)) })}
                    aria-label={`Dirección del factor ${i + 1}: ${factor.direction === "up" ? "sube la probabilidad" : "baja la probabilidad"}. Tocar para cambiar`}
                    className="flex size-11 shrink-0 items-center justify-center border text-lg font-bold"
                  >
                    {factor.direction === "up" ? "↑" : "↓"}
                  </button>
                  <Input
                    aria-label={`Factor ${i + 1}`}
                    maxLength={120}
                    value={factor.label}
                    onChange={(e) => patch({ factors: values.factors.map((f, j) => (j === i ? { ...f, label: e.target.value } : f)) })}
                    placeholder="Qué empuja tu estimación"
                    className="h-11"
                  />
                  {values.factors.length > 1 ? (
                    <Button type="button" variant="ghost" size="icon" onClick={() => patch({ factors: values.factors.filter((_, j) => j !== i) })}>
                      <X aria-hidden="true" />
                      <span className="sr-only">Quitar factor {i + 1}</span>
                    </Button>
                  ) : null}
                </div>
              ))}
              {values.factors.length < 3 ? (
                <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => patch({ factors: [...values.factors, { label: "", direction: "up" }] })}>
                  <Plus aria-hidden="true" /> Añadir factor
                </Button>
              ) : null}
            </fieldset>

            <div className="flex flex-col gap-2">
              <Label htmlFor={`${uid}-c`} className="text-xs font-semibold uppercase tracking-wider">
                ¿Qué te haría cambiar de opinión?
              </Label>
              <Textarea id={`${uid}-c`} maxLength={240} rows={2} value={values.changeMyMind} onChange={(e) => patch({ changeMyMind: e.target.value })} />
            </div>
          </div>
        ) : null}

        {step === last ? (
          <div className="flex flex-col gap-4">
            <dl className="flex flex-col divide-y border">
              <SummaryRow label="Probabilidad de SÍ" onEdit={() => goTo(0)}>
                <span className="text-2xl font-bold">{values.probability.trim()} %</span>
              </SummaryRow>
              <SummaryRow label="Factores" onEdit={() => goTo(1)}>
                <ul className="flex flex-col gap-0.5 text-sm">
                  {values.factors
                    .filter((f) => f.label.trim() !== "")
                    .map((f, i) => (
                      <li key={i}>
                        <span aria-hidden="true" className="font-bold">
                          {f.direction === "up" ? "↑" : "↓"}{" "}
                        </span>
                        <span className="sr-only">{f.direction === "up" ? "Sube: " : "Baja: "}</span>
                        {f.label.trim()}
                      </li>
                    ))}
                </ul>
              </SummaryRow>
              <SummaryRow label="Cambiaría de opinión si" onEdit={() => goTo(1)}>
                <p className="text-sm">{values.changeMyMind.trim()}</p>
              </SummaryRow>
            </dl>

            <details className="border">
              <summary className="flex min-h-11 cursor-pointer items-center px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Más detalles · opcional
              </summary>
              <div className="flex flex-col gap-5 border-t p-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor={`${uid}-a`} className="text-xs font-semibold uppercase tracking-wider">
                    Ancla (%) <span className="font-normal normal-case text-muted-foreground">· tu punto de partida</span>
                  </Label>
                  <Input id={`${uid}-a`} inputMode="decimal" value={values.anchor} onChange={(e) => patch({ anchor: e.target.value })} className="h-11 w-24" />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor={`${uid}-e`} className="text-xs font-semibold uppercase tracking-wider">
                    Evidencia <span className="font-normal normal-case text-muted-foreground">· enlace HTTPS, opcional</span>
                  </Label>
                  <Input
                    id={`${uid}-e`}
                    type="url"
                    inputMode="url"
                    value={values.evidence[0] ?? ""}
                    onChange={(e) => patch({ evidence: e.target.value === "" ? [] : [e.target.value] })}
                    placeholder="https://…"
                    className="h-11"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor={`${uid}-n`} className="text-xs font-semibold uppercase tracking-wider">
                    Nota <span className="font-normal normal-case text-muted-foreground">· opcional</span>
                  </Label>
                  <Textarea id={`${uid}-n`} maxLength={500} rows={2} value={values.note} onChange={(e) => patch({ note: e.target.value })} />
                </div>
              </div>
            </details>

            {address && funding.state === "unfunded" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-warning/50 bg-warning-soft p-3">
                <p className="text-sm font-semibold text-warning">Tu cuenta no tiene XLM de prueba</p>
                <Button type="button" size="sm" disabled={fundingBusy} onClick={() => void walletSession.requestFunds()}>
                  <Coins aria-hidden="true" /> {fundingBusy ? "Pidiendo…" : "Pedir XLM"}
                </Button>
              </div>
            ) : null}

            <p className="text-xs leading-5 text-muted-foreground">
              Se sella hasta el cierre ({new Date(closesAt * 1000).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "medium", timeStyle: "short" })} PET); luego es pública con tu dirección. No se mueve dinero.
            </p>
          </div>
        ) : null}

        <div aria-live="polite" className="flex flex-col gap-2 text-sm">
          {busy ? <p className="border bg-muted p-3 text-xs">{PHASE_TEXT[phase]}</p> : null}
          {message ? <p className="border border-destructive/50 p-3 text-xs text-destructive">{message}</p> : null}
          {errors.length > 0 ? (
            <ul className="list-inside list-disc border border-destructive/50 p-3 text-xs text-destructive">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : null}
          {step === last && roleBlocked ? <p className="border border-destructive/50 p-3 text-xs text-destructive">Esta cuenta es del curador o del resolvedor y no puede pronosticar.</p> : null}
        </div>

        <div className="flex flex-col gap-2">
          {step === last && address ? (
            <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                Wallet <span className="font-semibold text-foreground">{shortAddress(address)}</span> · Testnet
              </span>
              <button type="button" onClick={() => void walletSession.disconnect()} className="tap-44 inline-flex items-center gap-1 underline underline-offset-4">
                <LogOut aria-hidden="true" className="size-3" /> Desconectar
              </button>
            </p>
          ) : null}
          <div className="flex gap-2">
            {step > 0 ? (
              <Button type="button" variant="outline" size="lg" disabled={busy} onClick={() => goTo(step - 1)} className="font-bold uppercase tracking-wider">
                <ArrowLeft aria-hidden="true" /> Atrás
              </Button>
            ) : null}
            {step < last ? (
              <Button type="submit" size="lg" disabled={missingHere.length > 0} className="flex-1 font-bold uppercase tracking-wider">
                Siguiente <ArrowRight aria-hidden="true" />
              </Button>
            ) : address ? (
              <Button type="submit" size="lg" disabled={busy || roleBlocked || progress.done < progress.total} className="flex-1 font-bold uppercase tracking-wider">
                Firmar y sellar
              </Button>
            ) : (
              <Button type="button" size="lg" disabled={connecting} onClick={() => void connect()} className="flex-1 font-bold uppercase tracking-wider">
                <Wallet aria-hidden="true" /> {connecting ? "Conectando…" : "Conectar wallet"}
              </Button>
            )}
          </div>
          {step < last && missingHere.length > 0 ? <p className="text-xs text-muted-foreground">Falta: {missingHere.join(" y ")}.</p> : null}
          {step === last && !address ? <p className="text-xs text-muted-foreground">Conecta tu wallet de Stellar Testnet para firmar. No se mueve dinero.</p> : null}
        </div>
      </form>
    </section>
  );
}

/** Las tres fases como pestañas de progreso: las anteriores se pueden revisitar, las siguientes esperan a que la actual esté completa. */
function Stepper({ step, values, onGo }: { step: number; values: FormValues; onGo: (target: number) => void }) {
  return (
    <ol aria-label="Fases de la tesis" className="grid grid-cols-3 gap-px border bg-border text-center text-[11px] font-semibold uppercase tracking-wider">
      {FORM_STEPS.map((item, i) => {
        const done = i < step && stepMissing(i, values).length === 0;
        const reachable = stepReachable(i, values);
        return (
          <li key={item.id} aria-current={i === step ? "step" : undefined} className="bg-background">
            <button
              type="button"
              disabled={!reachable || i === step}
              onClick={() => onGo(i)}
              className={cn(
                "flex min-h-11 w-full items-center justify-center gap-1 px-1 py-2 disabled:cursor-default",
                i === step ? "bg-primary text-primary-foreground" : done ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {done ? <Check aria-hidden="true" className="size-3.5 text-link" /> : <span aria-hidden="true">{i + 1}.</span>}
              {item.short}
              {done ? <span className="sr-only"> (hecha)</span> : null}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function SummaryRow({ label, onEdit, children }: { label: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 p-3">
      <div className="flex min-w-0 flex-col gap-1">
        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</dt>
        <dd>{children}</dd>
      </div>
      <Button type="button" variant="ghost" size="sm" onClick={onEdit} className="shrink-0 text-muted-foreground">
        <Pencil aria-hidden="true" /> Editar<span className="sr-only"> {label}</span>
      </Button>
    </div>
  );
}

"use client";

import { Download, Trash2 } from "lucide-react";
import { useId, useMemo, useState, useSyncExternalStore } from "react";

import { evaluate, formatCents, parseCents } from "@/domain/decision/threshold";
import { createDecisionRegister, DECISIONS_KEY, DISCLAIMER, type DecisionAction, type DecisionSnapshot, reviewDecision } from "@/lib/decision-register";
import { formatBpsPercent } from "@/lib/question-view";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { SectionRule } from "./stat-grid";

const EVENT = "praev-decisions";

/** Identidad y hora del cliente de un snapshot nuevo (fuera del render: es impuro por naturaleza). */
const newSnapshotMeta = () => ({ id: crypto.randomUUID(), capturedAtClient: Math.floor(Date.now() / 1000) });

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** La lista guardada como texto estable (para `useSyncExternalStore`); en el servidor, vacía. */
function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
const snapshotText = () => {
  try {
    return window.localStorage.getItem(DECISIONS_KEY) ?? "";
  } catch {
    return "";
  }
};

const ACTIONS: { value: DecisionAction; label: string }[] = [
  { value: "review", label: "Revisar alternativa" },
  { value: "act", label: "Actuar" },
  { value: "wait", label: "Esperar" },
];

const MESSAGE = {
  review: "Se alcanzó el umbral definido por ti: revisa la alternativa.",
  wait: "La probabilidad está por debajo de tu umbral.",
  indifferent: "La probabilidad iguala tu umbral: te es indiferente.",
} as const;

const OUTCOME_LABEL = { YES: "SÍ", NO: "NO", INVALID: "invalidada" } as const;

/**
 * Simulador de decisión local (HU-35) y Decision Register (HU-36). Los montos son ficticios y
 * nunca salen del navegador; el resultado es «revisa la alternativa», jamás una orden.
 */
export function DecisionSimulator({
  questionId,
  closesAt,
  probabilityBps,
  probabilitySource,
  outcome,
}: {
  questionId: string;
  closesAt: number;
  probabilityBps: number | null;
  probabilitySource: "consensus" | "anchor" | null;
  outcome: "YES" | "NO" | "INVALID" | null;
}) {
  const uid = useId();
  const [cost, setCost] = useState("11000");
  const [loss, setLoss] = useState("20000");
  const [action, setAction] = useState<DecisionAction>("review");
  const [rationale, setRationale] = useState("");
  const [saved, setSaved] = useState<string | null>(null);

  const stored = useSyncExternalStore(subscribe, snapshotText, () => "");
  const mine: DecisionSnapshot[] = useMemo(() => {
    const register = createDecisionRegister({ getItem: () => stored || null, setItem: () => undefined, removeItem: () => undefined });
    return register.list(questionId);
  }, [stored, questionId]);

  const c = parseCents(cost);
  const l = parseCents(loss);
  const verdict = c.ok && l.ok ? evaluate(probabilityBps, c.cents, l.cents) : null;

  function save() {
    if (!c.ok || !l.ok || probabilityBps === null || probabilitySource === null) return;
    createDecisionRegister(browserStorage()).add({
      schemaVersion: 1,
      ...newSnapshotMeta(),
      questionId,
      mode: "DEMO",
      probabilityBps,
      probabilitySource,
      thresholdInputs: { mitigationCostCents: c.cents.toString(), avoidableLossCents: l.cents.toString(), currency: "USD" },
      action,
      rationale: rationale.trim().slice(0, 140),
      deadline: closesAt,
      disclaimer: DISCLAIMER,
    });
    window.dispatchEvent(new Event(EVENT));
    setSaved("Decisión guardada en este navegador.");
    setRationale("");
  }

  function exportJson() {
    const blob = new Blob([createDecisionRegister(browserStorage()).export()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "praev-decisiones.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearAll() {
    createDecisionRegister(browserStorage()).clear();
    window.dispatchEvent(new Event(EVENT));
    setSaved("Historial local borrado.");
  }

  return (
    <section aria-labelledby="decision" className="flex flex-col gap-4">
      <SectionRule id="decision" title="Simulador de decisión" />
      <p className="text-xs leading-5 text-muted-foreground">
        Ficticio y local: tus montos no salen de este navegador. Supone que actuar cuesta C siempre y evita L completo si ocurre el evento. {DISCLAIMER}
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-c`} className="text-xs font-semibold uppercase tracking-wider">
            Coste de actuar (USD)
          </Label>
          <Input id={`${uid}-c`} inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} aria-invalid={!c.ok} className="h-11" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-l`} className="text-xs font-semibold uppercase tracking-wider">
            Pérdida evitable (USD)
          </Label>
          <Input id={`${uid}-l`} inputMode="decimal" value={loss} onChange={(e) => setLoss(e.target.value)} aria-invalid={!l.ok} className="h-11" />
        </div>
      </div>
      {!c.ok ? <p className="text-xs text-destructive">Coste: {c.reason}</p> : null}
      {!l.ok ? <p className="text-xs text-destructive">Pérdida: {l.reason}</p> : null}

      <div aria-live="polite" className="flex flex-col gap-2 border p-4">
        {probabilityBps === null ? (
          <p className="text-sm text-muted-foreground">Todavía no hay una probabilidad con la que calcular.</p>
        ) : verdict === null ? (
          <p className="text-sm text-muted-foreground">Completa los montos.</p>
        ) : verdict.kind === "na" ? (
          <p className="text-sm text-muted-foreground">{verdict.reason}</p>
        ) : (
          <>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Umbral p* = C/L = <span className="font-bold text-foreground">{verdict.thresholdPercent} %</span>
              {verdict.thresholdBps > 10_000 ? " (ninguna probabilidad lo alcanza)" : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              Probabilidad usada: <span className="font-bold text-foreground">{formatBpsPercent(probabilityBps)}</span> ·{" "}
              {probabilitySource === "consensus" ? "consenso revelado" : "ancla histórica (aún no hay consenso)"}
            </p>
            <p className={cn("text-sm font-bold", verdict.kind === "review" && "text-link")}>{MESSAGE[verdict.kind]}</p>
            <p className="text-xs text-muted-foreground">Pérdida esperada si no actúas: {formatCents(verdict.expectedLossCents)} USD (no es un ahorro probado).</p>
          </>
        )}
      </div>

      {probabilityBps !== null && c.ok && l.ok ? (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-xs font-semibold uppercase tracking-wider">Guardar mi decisión</legend>
          <div className="grid grid-cols-3 gap-px border bg-border">
            {ACTIONS.map((a) => (
              <label key={a.value} className={cn("flex min-h-11 cursor-pointer items-center justify-center bg-background px-1 text-center text-[11px] font-semibold uppercase tracking-wider has-[:checked]:bg-primary has-[:checked]:text-primary-foreground")}>
                <input type="radio" name={`${uid}-a`} value={a.value} checked={action === a.value} onChange={() => setAction(a.value)} className="sr-only" />
                {a.label}
              </label>
            ))}
          </div>
          <Input aria-label="Motivo (opcional)" maxLength={140} placeholder="Motivo (opcional, sin datos personales)" value={rationale} onChange={(e) => setRationale(e.target.value)} className="h-11" />
          <Button type="button" onClick={save} className="w-fit font-bold uppercase tracking-wider">
            Guardar decisión
          </Button>
        </fieldset>
      ) : null}
      {saved ? <p aria-live="polite" className="text-xs text-muted-foreground">{saved}</p> : null}

      {mine.length > 0 ? (
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-px border bg-border">
            {mine.map((s) => {
              const review = outcome ? reviewDecision(s, outcome) : null;
              return (
                <li key={s.id} className="flex flex-col gap-1 bg-background p-3 text-xs">
                  <p className="font-semibold">
                    {ACTIONS.find((a) => a.value === s.action)?.label} · con {formatBpsPercent(s.probabilityBps)} ({s.probabilitySource === "consensus" ? "consenso" : "ancla"})
                  </p>
                  {s.rationale ? <p className="text-muted-foreground">{s.rationale}</p> : null}
                  <p className="text-muted-foreground">{new Date(s.capturedAtClient * 1000).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "short", timeStyle: "short" })} (hora de tu navegador)</p>
                  {review ? (
                    <p className="border-t pt-1 text-muted-foreground">
                      Resultado: <span className="font-semibold text-foreground">{review.outcome ? OUTCOME_LABEL[review.outcome] : "—"}</span>
                      {review.brier !== null ? ` · Brier de tu probabilidad ${review.brier.toFixed(3).replace(".", ",")}` : ""}. {review.note}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={exportJson}>
              <Download aria-hidden="true" /> Exportar JSON
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={clearAll}>
              <Trash2 aria-hidden="true" /> Borrar historial
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

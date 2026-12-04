"use client";

import { Check as CheckIcon, Loader2, Minus, ShieldCheck, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { browserChainReader } from "@/lib/chain-reader-browser";
import { allVerified, type Check, type ProofInput, type RevealedInput, verifyProof } from "@/lib/verify";
import { cn } from "@/lib/utils";

/** Baja los bytes de la fuente que respaldan la resolución; si algo falla, esa comprobación queda «no aplica». */
async function downloadEvidence(proof: ProofInput): Promise<{ bytes: Uint8Array }[] | null> {
  if (!proof.receipts.resolution) return null;
  try {
    const list = await fetch(`/api/v1/questions/${proof.questionId}/evidence?purpose=resolution`, { cache: "no-store" });
    if (!list.ok) return null;
    const { items } = (await list.json()) as { items: { contentUrl: string }[] };
    return await Promise.all(
      items.map(async (item) => {
        const response = await fetch(item.contentUrl, { cache: "no-store" });
        if (!response.ok) throw new Error("descarga fallida");
        return { bytes: new Uint8Array(await response.arrayBuffer()) };
      }),
    );
  } catch {
    return null;
  }
}

const ICON = { ok: CheckIcon, fail: X, na: Minus } as const;

/**
 * Recalcula la prueba en TU navegador y la compara con el contrato de Stellar.
 * No usa el servidor de praev para decidir nada: solo para descargar los bytes.
 */
export function VerifyPanel({ proof, revealed }: { proof: ProofInput; revealed: RevealedInput[] }) {
  const [state, setState] = useState<"idle" | "running" | "done" | "error">("idle");
  const [checks, setChecks] = useState<Check[]>([]);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const run = useCallback(async () => {
    setState("running");
    setError(null);
    try {
      const reader = await browserChainReader();
      setChecks(await verifyProof(proof, reader, revealed, await downloadEvidence(proof)));
      setState("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo leer el contrato.");
      setState("error");
    }
  }, [proof, revealed]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
  }, [run]);

  const verified = state === "done" && allVerified(checks);
  const failed = state === "done" && checks.some((check) => check.status === "fail");
  const passedCount = checks.filter((check) => check.status === "ok").length;
  const notApplicableCount = checks.filter((check) => check.status === "na").length;

  return (
    <section aria-label="Resultado de la verificación" className="flex flex-col gap-4">
      <div
        aria-live="polite"
        className={cn(
          "flex items-center gap-3 rounded-xl border p-4",
          verified && "bg-primary text-primary-foreground",
          failed && "border-destructive/60 bg-destructive/10 text-destructive",
        )}
      >
        {state === "running" || state === "idle" ? <Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" /> : <ShieldCheck aria-hidden="true" className="size-5" />}
        <p className="text-sm font-bold">
          {state === "running" || state === "idle"
            ? "Comprobando el registro en Stellar…"
            : state === "error"
              ? "No se pudo completar la verificación"
              : verified
                ? notApplicableCount > 0
                  ? `Las comprobaciones disponibles coinciden (${passedCount} correctas; ${notApplicableCount} no aplican).`
                  : `El registro coincide (${passedCount} comprobaciones correctas).`
                : `${checks.filter((check) => check.status === "fail").length} comprobación(es) no coinciden.`}
        </p>
      </div>
      {error ? <p className="rounded-lg border border-destructive/50 p-3 text-sm text-destructive">{error} Reintenta en unos segundos.</p> : null}

      {checks.length > 0 ? (
        <details open={failed} className="rounded-xl border bg-card">
          <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold">
            Ver las {checks.length} comprobaciones técnicas
          </summary>
          <ul className="flex flex-col gap-px border-t bg-border">
            {checks.map((c) => {
              const Icon = ICON[c.status];
              return (
                <li key={c.id} className="flex items-start gap-3 bg-background p-3">
                  <span
                    className={cn(
                      "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                      c.status === "ok" && "border-primary bg-primary text-primary-foreground",
                      c.status === "fail" && "border-destructive bg-destructive text-background",
                      c.status === "na" && "text-muted-foreground",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-3.5" />
                    <span className="sr-only">{c.status === "ok" ? "Correcto" : c.status === "fail" ? "Falló" : "No aplica todavía"}</span>
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-sm font-medium leading-snug">{c.label}</p>
                    {c.detail ? <p className="break-all font-mono text-xs text-muted-foreground">{c.detail}</p> : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </details>
      ) : null}

      <Button variant="outline" onClick={() => void run()} disabled={state === "running"} className="w-fit font-semibold">
        Volver a comprobar
      </Button>
    </section>
  );
}

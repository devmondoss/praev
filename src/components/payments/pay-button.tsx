"use client";

import { ExternalLink, Wallet } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useWallet, walletSession } from "@/components/wallet/use-wallet";
import { signXdr, WalletError } from "@/lib/wallet";
import { PAY_ASSETS, PAY_COPY, PAY_NOTE, PAY_PHASE_TEXT, priceLabel, type PayPhase } from "@/lib/pay-copy";
import type { AssetCode } from "@/lib/stellar/assets";
import { cn } from "@/lib/utils";

/** Qué se paga: un patrocinio a una pregunta o una propina a quien ya publicó un pronóstico. */
export type PayTarget = { purpose: "sponsor"; questionId: string } | { purpose: "tip"; maker: string; questionId?: string };

type ApiErrorBody = { error?: { code?: string; message?: string } };
type Api<T> = { ok: true; body: T } | { ok: false; message: string };

async function api<T>(path: string, init?: RequestInit): Promise<Api<T>> {
  try {
    const response = await fetch(path, { ...init, cache: "no-store" });
    const body = (await response.json()) as T & ApiErrorBody;
    if (!response.ok) return { ok: false, message: body.error?.message ?? "Error inesperado." };
    return { ok: true, body };
  } catch {
    return { ok: false, message: "No se pudo conectar con praev. Revisa tu conexión." };
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Receipt = { state: "confirmed" | "failed" | "submitted" | "prepared"; explorer: string; reason: string | null };

/**
 * Pago de precio fijo con la wallet de la persona (ADR-043, ADR-047). El monto lo decide el
 * servidor; aquí solo se elige el activo. Nada de esto depende del resultado de una pregunta.
 * No se simula la red: «confirmado» solo aparece cuando el servidor lo comprobó en Horizon.
 * `bare` omite el título cuando el botón vive dentro de un desplegable que ya lo nombra (ADR-055).
 */
export function PayButton({ target, className, bare = false }: { target: PayTarget; className?: string; bare?: boolean }) {
  const uid = useId();
  const { address, connecting } = useWallet();
  const [asset, setAsset] = useState<AssetCode>("XLM");
  const [phase, setPhase] = useState<PayPhase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => void (mounted.current = false);
  }, []);

  const copy = PAY_COPY[target.purpose];
  const busy = phase !== "idle" && phase !== "failed" && phase !== "confirmed";
  const ownTip = target.purpose === "tip" && address !== null && address === target.maker;

  function fail(text: string) {
    if (!mounted.current) return;
    setMessage(text);
    setPhase("failed");
  }

  async function connect() {
    setMessage(null);
    const ok = await walletSession.connect();
    if (!ok && mounted.current) setMessage(walletSession.getSnapshot().error ?? "No se pudo conectar la wallet.");
  }

  async function pay() {
    if (!address) return;
    setMessage(null);
    setReceipt(null);
    setPhase("preparing");

    const request =
      target.purpose === "sponsor"
        ? { purpose: "sponsor", asset, payer: address, reference: { type: "question", id: target.questionId } }
        : { purpose: "tip", asset, payer: address, maker: target.maker, ...(target.questionId ? { questionId: target.questionId } : {}) };
    const prepared = await api<{ intentId: string; unsignedXdr: string }>("/api/v1/payments/prepare", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
    });
    if (!prepared.ok) return fail(prepared.message);

    setPhase("signing");
    let signedXdr: string;
    try {
      signedXdr = await signXdr(prepared.body.unsignedXdr, address);
    } catch (error) {
      return fail(error instanceof WalletError ? error.message : "La wallet no pudo firmar.");
    }

    setPhase("submitting");
    const submitted = await api<Receipt & { txHash: string }>("/api/v1/payments/submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ intentId: prepared.body.intentId, signedXdr }),
    });
    if (!submitted.ok) return fail(submitted.message);

    let current: Receipt = submitted.body;
    const { txHash } = submitted.body;
    setPhase("confirming");
    // Sondeo con espera creciente (hasta ~45 s). Que aún no esté en un ledger no es un fallo.
    for (const delay of [1000, 2000, 4000, 5000, 5000, 5000, 5000, 5000, 5000, 5000]) {
      if (current.state !== "submitted" && current.state !== "prepared") break;
      await wait(delay);
      const status = await api<Receipt>(`/api/v1/payments/${txHash}`);
      if (status.ok) current = status.body;
    }
    if (!mounted.current) return;
    if (current.state === "confirmed") {
      setReceipt(current);
      setPhase("confirmed");
    } else if (current.state === "failed") {
      fail(current.reason ?? "La red rechazó el pago.");
    } else {
      fail(`Sin confirmación todavía. No lo repitas: revisa la transacción ${txHash.slice(0, 12)}… en el explorador y vuelve en un minuto.`);
    }
  }

  if (phase === "confirmed" && receipt) {
    return (
      <div role="status" className={cn("flex flex-col gap-2 rounded-xl border bg-card p-4", className)}>
        <p className="text-sm font-semibold">{PAY_PHASE_TEXT.confirmed}</p>
        <p className="text-xs leading-5 text-muted-foreground">Gracias. Es un pago de prueba con monto fijo; no cambia ningún resultado.</p>
        <a href={receipt.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-link underline underline-offset-4">
          Ver la transacción <ExternalLink aria-hidden="true" className="size-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4", className)}>
      <div className="flex flex-col gap-1">
        {bare ? null : <p className="text-sm font-semibold">{copy.title}</p>}
        <p className="text-[13px] leading-5 text-muted-foreground">{copy.lead}</p>
      </div>

      <fieldset className="flex flex-col gap-2" disabled={busy}>
        <legend className="sr-only">Activo de prueba</legend>
        <div className="grid grid-cols-2 gap-2">
          {PAY_ASSETS.map((option) => (
            <label
              key={option}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-3 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                asset === option ? "border-primary bg-primary text-primary-foreground" : "bg-background text-foreground hover:bg-muted",
              )}
            >
              <input type="radio" name={`${uid}-asset`} value={option} checked={asset === option} onChange={() => setAsset(option)} className="sr-only" />
              {priceLabel(target.purpose, option)}
            </label>
          ))}
        </div>
      </fieldset>

      {ownTip ? (
        <p className="text-xs text-muted-foreground">Este pronóstico es tuyo: no puedes agradecerte a ti mismo.</p>
      ) : address ? (
        <Button type="button" disabled={busy} onClick={() => void pay()} className="font-semibold">
          {busy ? "Procesando…" : `${copy.action} · ${priceLabel(target.purpose, asset)} de prueba`}
        </Button>
      ) : (
        <Button type="button" disabled={connecting} onClick={() => void connect()} className="font-semibold">
          <Wallet aria-hidden="true" /> {connecting ? "Conectando…" : "Conectar wallet para firmar"}
        </Button>
      )}

      <div aria-live="polite" className="flex flex-col gap-2">
        {busy ? <p className="rounded-lg border bg-muted p-3 text-xs">{PAY_PHASE_TEXT[phase]}</p> : null}
        {message ? <p className="rounded-lg border border-destructive/50 p-3 text-xs text-destructive">{message}</p> : null}
      </div>
      <p className="text-[11px] leading-4 text-muted-foreground">{PAY_NOTE}</p>
    </div>
  );
}

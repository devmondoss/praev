"use client";

import { Check, Copy, ExternalLink, LogOut, Wallet } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { friendbotUrl } from "@/lib/guide";
import { shortAddress } from "@/lib/question-view";

import { useWallet, walletSession } from "./use-wallet";

/**
 * Botón de la cabecera. Sin wallet conecta directamente (el selector del kit
 * usa su propio modal, por eso no abrimos otro encima). Si falla, o con la
 * wallet conectada, abre un diálogo con el motivo o con la dirección.
 */
export function WalletButton() {
  const { address, connecting, error } = useWallet();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function connect() {
    setOpen(false);
    const ok = await walletSession.connect();
    if (!ok) setOpen(true);
  }

  async function copy() {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Sin permiso de portapapeles: la dirección completa sigue visible.
    }
  }

  return (
    <>
      <Button
        variant={address ? "secondary" : "outline"}
        size={address ? "default" : "icon"}
        disabled={connecting}
        onClick={() => (address ? setOpen(true) : void connect())}
        className={address ? "gap-1.5 font-semibold" : undefined}
      >
        <Wallet aria-hidden="true" />
        {address ? (
          <>
            <span aria-hidden="true">{shortAddress(address)}</span>
            <span className="sr-only">Tu wallet {shortAddress(address)}. Abrir detalles</span>
          </>
        ) : (
          <span className="sr-only">{connecting ? "Conectando wallet…" : "Conectar wallet"}</span>
        )}
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) walletSession.clearError();
        }}
      >
        <DialogContent>
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle className="text-lg">{address ? "Tu wallet" : "No pudimos conectar"}</DialogTitle>
            {address ? (
              <>
                <DialogDescription className="text-sm leading-6">
                  Conectada en Stellar Testnet. Conectar no te autentica ni mueve dinero: solo muestra tu dirección.
                </DialogDescription>
                <p className="break-all border bg-muted p-3 font-mono text-xs leading-5">{address}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => void copy()}>
                    {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                    {copied ? "Copiada" : "Copiar dirección"}
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <a href={friendbotUrl(address)} target="_blank" rel="noopener noreferrer">
                      <ExternalLink aria-hidden="true" />
                      XLM de prueba
                      <span className="sr-only"> (Friendbot, se abre en otra pestaña)</span>
                    </a>
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  className="w-fit text-muted-foreground"
                  onClick={() => {
                    void walletSession.disconnect();
                    setOpen(false);
                  }}
                >
                  <LogOut aria-hidden="true" /> Desconectar
                </Button>
              </>
            ) : (
              <>
                <DialogDescription className="text-sm leading-6">
                  {error ?? "La wallet no respondió."}
                </DialogDescription>
                <p className="text-xs leading-5 text-muted-foreground">
                  Revisa que la extensión esté abierta, desbloqueada y en <strong>Testnet</strong>. Si no tienes una, instala Freighter, xBull o Lobstr.
                </p>
                <Button onClick={() => void connect()} className="font-bold uppercase tracking-wider">
                  Reintentar
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

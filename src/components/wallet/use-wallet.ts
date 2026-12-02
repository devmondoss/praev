"use client";

import { useEffect, useSyncExternalStore } from "react";

import { checkFunding, requestTestFunds } from "@/lib/funding";
import { connectWallet, disconnectWallet, rememberedAddress } from "@/lib/wallet";
import { createWalletSession, DISCONNECTED } from "@/lib/wallet-session";

/** Una sola sesión por pestaña: la cabecera, la guía y los formularios ven la misma wallet. */
export const walletSession = createWalletSession({
  connect: connectWallet,
  disconnect: disconnectWallet,
  remembered: rememberedAddress,
  checkFunding: (address) => checkFunding(address),
  requestFunds: (address) => requestTestFunds(address),
});

export function useWallet() {
  return useSyncExternalStore(walletSession.subscribe, walletSession.getSnapshot, () => DISCONNECTED);
}

/**
 * Al abrir la página recupera la sesión recordada (sin selector) y, al volver a la pestaña, relee
 * el saldo mientras la cuenta no tenga fondos: así se «resincroniza» sola tras pedir XLM o usar la wallet.
 */
export function useWalletBoot() {
  useEffect(() => {
    walletSession.restore();
    const onFocus = () => {
      if (document.visibilityState === "visible" && walletSession.getSnapshot().funding.state !== "funded") {
        void walletSession.refreshFunding();
      }
    };
    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
}

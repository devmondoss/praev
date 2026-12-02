"use client";

import { useSyncExternalStore } from "react";

import { connectWallet, disconnectWallet } from "@/lib/wallet";
import { createWalletSession, DISCONNECTED } from "@/lib/wallet-session";

/** Una sola sesión por pestaña: la cabecera, la guía y los formularios ven la misma wallet. */
export const walletSession = createWalletSession({ connect: connectWallet, disconnect: disconnectWallet });

export function useWallet() {
  return useSyncExternalStore(walletSession.subscribe, walletSession.getSnapshot, () => DISCONNECTED);
}

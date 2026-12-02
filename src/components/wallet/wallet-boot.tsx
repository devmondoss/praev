"use client";

import { useWalletBoot } from "./use-wallet";

/** Sin pantalla: monta la recuperación de la sesión una vez, en el layout. */
export function WalletBoot() {
  useWalletBoot();
  return null;
}

/**
 * Sesión de wallet compartida por la cabecera, la guía y los formularios.
 * Puro y sin conocer el kit ni la red: recibe todo por inyección, así se prueba sin
 * navegador. Vive en memoria; lo único que persiste es lo que el propio kit guarda en el
 * navegador de la persona, y de ahí `restore` recupera la sesión al abrir la página.
 * Conectar da una dirección, no autentica, y praev no guarda nada en su servidor.
 */
import type { Funding } from "./funding";

export type WalletSnapshot = {
  address: string | null;
  connecting: boolean;
  error: string | null;
  /** Estado de la cuenta en la red; se relee tras conectar, al volver a la pestaña y al pedir fondos. */
  funding: Funding;
  fundingBusy: boolean;
};

export const DISCONNECTED: WalletSnapshot = {
  address: null,
  connecting: false,
  error: null,
  funding: { state: "unknown" },
  fundingBusy: false,
};

type Deps = {
  connect: () => Promise<string>;
  disconnect: () => Promise<void>;
  /** Dirección recordada por el kit en este navegador, si la hay. */
  remembered?: () => string | null;
  checkFunding?: (address: string) => Promise<Funding>;
  requestFunds?: (address: string) => Promise<Funding>;
};

export function createWalletSession(deps: Deps) {
  let snapshot: WalletSnapshot = DISCONNECTED;
  let inflight: Promise<boolean> | null = null;
  const listeners = new Set<() => void>();

  function set(next: Partial<WalletSnapshot>) {
    snapshot = { ...snapshot, ...next };
    listeners.forEach((listener) => listener());
  }

  /** Aplica el resultado solo si la persona sigue en la misma cuenta que cuando se pidió. */
  async function settleFunding(address: string, job: Promise<Funding>) {
    set({ fundingBusy: true });
    const funding = await job.catch((): Funding => ({ state: "unknown" }));
    if (snapshot.address === address) set({ funding, fundingBusy: false });
  }

  async function refreshFunding() {
    const { address } = snapshot;
    if (address && deps.checkFunding) await settleFunding(address, deps.checkFunding(address));
  }

  async function run(): Promise<boolean> {
    set({ connecting: true, error: null });
    try {
      set({ address: await deps.connect(), connecting: false, funding: { state: "unknown" } });
    } catch (error) {
      set({ connecting: false, error: error instanceof Error ? error.message : "No se pudo conectar la wallet." });
      return false;
    }
    void refreshFunding();
    return true;
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    /** Abre el selector de wallets. Dos toques seguidos comparten la misma conexión en curso. */
    connect(): Promise<boolean> {
      inflight ??= run().finally(() => {
        inflight = null;
      });
      return inflight;
    },
    /** Recupera la sesión que el kit recuerda, sin abrir ningún selector. `false` si no había ninguna. */
    restore(): boolean {
      if (snapshot.address) return true;
      const address = deps.remembered?.() ?? null;
      if (!address) return false;
      set({ address, error: null, funding: { state: "unknown" } });
      void refreshFunding();
      return true;
    },
    refreshFunding,
    /** Pide XLM de prueba y relee el saldo. */
    async requestFunds() {
      const { address } = snapshot;
      if (address && deps.requestFunds && !snapshot.fundingBusy) await settleFunding(address, deps.requestFunds(address));
    },
    async disconnect() {
      try {
        await deps.disconnect();
      } catch {
        // Nada que desconectar.
      }
      set({ address: null, error: null, funding: { state: "unknown" }, fundingBusy: false });
    },
    clearError() {
      if (snapshot.error !== null) set({ error: null });
    },
  };
}

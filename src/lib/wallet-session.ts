/**
 * Sesión de wallet compartida por la cabecera, la guía y los formularios.
 * Puro y sin conocer el kit: recibe `connect`/`disconnect` por inyección, así se
 * prueba sin navegador. Solo vive en memoria: conectar da una dirección, no
 * autentica, y tras recargar la página hay que volver a conectar.
 */
export type WalletSnapshot = { address: string | null; connecting: boolean; error: string | null };

export const DISCONNECTED: WalletSnapshot = { address: null, connecting: false, error: null };

export function createWalletSession(deps: { connect: () => Promise<string>; disconnect: () => Promise<void> }) {
  let snapshot: WalletSnapshot = DISCONNECTED;
  let inflight: Promise<boolean> | null = null;
  const listeners = new Set<() => void>();

  function set(next: Partial<WalletSnapshot>) {
    snapshot = { ...snapshot, ...next };
    listeners.forEach((listener) => listener());
  }

  async function run(): Promise<boolean> {
    set({ connecting: true, error: null });
    try {
      set({ address: await deps.connect(), connecting: false });
      return true;
    } catch (error) {
      set({ connecting: false, error: error instanceof Error ? error.message : "No se pudo conectar la wallet." });
      return false;
    }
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
    async disconnect() {
      try {
        await deps.disconnect();
      } catch {
        // Nada que desconectar.
      }
      set({ address: null, error: null });
    },
    clearError() {
      if (snapshot.error !== null) set({ error: null });
    },
  };
}

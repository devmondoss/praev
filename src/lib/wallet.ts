/**
 * Conexión y firma con Stellar Wallets Kit v2 (06-stellar/05-wallet-transactions).
 * Solo se importa desde componentes cliente. El kit se carga bajo demanda para no
 * pesar en la primera pantalla. Conectar NO es autenticar: solo da la dirección.
 * La red se verifica siempre: mainnet se rechaza.
 */
import { TESTNET_PASSPHRASE } from "./env";
import { isStellarAccountId } from "./schemas/stellar";

type Kit = (typeof import("@creit.tech/stellar-wallets-kit/sdk"))["StellarWalletsKit"];

let kitPromise: Promise<Kit> | null = null;

async function loadKit(): Promise<Kit> {
  kitPromise ??= (async () => {
    const [{ StellarWalletsKit }, { Networks }, varial, xbull, albedo, lobstr, hana, rabet] = await Promise.all([
      import("@creit.tech/stellar-wallets-kit/sdk"),
      import("@creit.tech/stellar-wallets-kit/types"),
      import("@creit.tech/stellar-wallets-kit/modules/varial"),
      import("@creit.tech/stellar-wallets-kit/modules/xbull"),
      import("@creit.tech/stellar-wallets-kit/modules/albedo"),
      import("@creit.tech/stellar-wallets-kit/modules/lobstr"),
      import("@creit.tech/stellar-wallets-kit/modules/hana"),
      import("@creit.tech/stellar-wallets-kit/modules/rabet"),
    ]);
    StellarWalletsKit.init({
      modules: [new varial.VarialModule(), new xbull.xBullModule(), new albedo.AlbedoModule(), new lobstr.LobstrModule(), new hana.HanaModule(), new rabet.RabetModule()],
      network: Networks.TESTNET,
    });
    return StellarWalletsKit;
  })();
  return kitPromise;
}

export class WalletError extends Error {
  constructor(
    readonly kind: "rejected" | "wrong_network" | "unavailable",
    message: string,
  ) {
    super(message);
    this.name = "WalletError";
  }
}

/** Mensaje de rechazo/cancelación de cualquier wallet → `rejected`; el resto es un fallo de la wallet. */
function classify(error: unknown): WalletError {
  if (error instanceof WalletError) return error;
  const text = error instanceof Error ? error.message : typeof error === "object" && error ? JSON.stringify(error) : String(error);
  if (/reject|denied|declin|cancel|closed|user/i.test(text)) return new WalletError("rejected", "Cancelaste la acción en la wallet. Tu borrador sigue aquí.");
  return new WalletError("unavailable", "La wallet no respondió. Revisa que esté abierta y desbloqueada.");
}

/** Abre el selector de wallets y devuelve la dirección conectada en testnet. */
export async function connectWallet(): Promise<string> {
  try {
    const kit = await loadKit();
    const { address } = await kit.authModal();
    await assertTestnet(kit);
    return address;
  } catch (error) {
    throw classify(error);
  }
}

async function assertTestnet(kit: Kit): Promise<void> {
  try {
    const { networkPassphrase } = await kit.getNetwork();
    if (networkPassphrase !== TESTNET_PASSPHRASE) {
      throw new WalletError("wrong_network", "Tu wallet está en otra red. praev solo funciona en Stellar Testnet: cámbiala y vuelve a conectar.");
    }
  } catch (error) {
    if (error instanceof WalletError) throw error;
    // Algunas wallets (Albedo, xBull) no informan la red: la tx lleva la passphrase de testnet y la red la valida.
  }
}

/** Firma un XDR de testnet con la wallet conectada. Devuelve el XDR firmado. */
export async function signXdr(xdr: string, address: string): Promise<string> {
  try {
    const kit = await loadKit();
    await assertTestnet(kit);
    const { signedTxXdr } = await kit.signTransaction(xdr, { networkPassphrase: TESTNET_PASSPHRASE, address });
    return signedTxXdr;
  } catch (error) {
    throw classify(error);
  }
}

export async function disconnectWallet(): Promise<void> {
  try {
    const kit = await loadKit();
    await kit.disconnect();
  } catch {
    // Nada que desconectar.
  }
}

/**
 * Firma un texto con la wallet (SEP-53 `signMessage`). Sirve para firmar una propuesta sin mover
 * dinero ni enviar nada a la red. Devuelve la firma tal como la entrega la wallet (base64 o hex).
 */
export async function signText(message: string, address: string): Promise<string> {
  try {
    const kit = await loadKit();
    await assertTestnet(kit);
    const { signedMessage } = await kit.signMessage(message, { networkPassphrase: TESTNET_PASSPHRASE, address });
    return signedMessage;
  } catch (error) {
    throw classify(error);
  }
}

/**
 * Dirección con la que esta persona ya conectó en este navegador. El kit la guarda por su cuenta en
 * `localStorage` y la restaura al cargarse; leerla aquí es gratis (no carga el kit) y permite volver
 * a mostrar la sesión al abrir la página sin abrir ningún selector. Nada de esto llega a praev.
 */
export function rememberedAddress(): string | null {
  try {
    const address = localStorage.getItem("@StellarWalletsKit/activeAddress");
    return address && isStellarAccountId(address) ? address : null;
  } catch {
    return null;
  }
}

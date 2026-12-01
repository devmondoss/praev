import "server-only";

import { Keypair } from "@stellar/stellar-sdk";

import { sha256 } from "@/lib/hash";

/**
 * Firma de mensaje SEP-53 (`signMessage` de las wallets): la wallet firma
 * `SHA-256("Stellar Signed Message:\n" + mensaje)` con la clave de la cuenta. Acepta la firma
 * en base64 o en hex. Una firma válida prueba que quien controla esa cuenta escribió ese texto.
 */
export async function verifyMessageSignature(address: string, message: string, signature: string): Promise<boolean> {
  let sig: Buffer;
  if (/^[0-9a-fA-F]{128}$/.test(signature)) sig = Buffer.from(signature, "hex");
  else if (/^[A-Za-z0-9+/]{86}==$/.test(signature)) sig = Buffer.from(signature, "base64");
  else return false;
  try {
    const digest = await sha256(new TextEncoder().encode(`Stellar Signed Message:\n${message}`));
    return Keypair.fromPublicKey(address).verify(Buffer.from(digest), sig);
  } catch {
    return false;
  }
}

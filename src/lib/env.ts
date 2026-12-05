import { z } from "zod";

import { isStellarAccountId } from "@/lib/schemas/stellar";
import { HORIZON_TESTNET_URL, isOfficialTestnetHorizon } from "@/lib/stellar/network";

export const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";
export const DEFAULT_TESTNET_RPC_URL = "https://soroban-testnet.stellar.org";

const account = z.string().refine(isStellarAccountId, { message: "dirección Stellar (G…) inválida" });

/**
 * Server configuration. praev only runs on Stellar testnet: any other
 * network value fails closed instead of silently falling back.
 */
export const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
  STELLAR_RPC_URL: z.url().default(DEFAULT_TESTNET_RPC_URL),
  STELLAR_HORIZON_URL: z
    .url()
    .refine(isOfficialTestnetHorizon, { message: "praev solo usa Horizon de testnet" })
    .default(HORIZON_TESTNET_URL),
  NEXT_PUBLIC_STELLAR_NETWORK: z
    .literal("testnet", { error: "praev solo opera en Stellar testnet" })
    .default("testnet"),
  NEXT_PUBLIC_PRAEV_CONTRACT_ID: z.string().optional(),
  // Direcciones públicas de las cuentas operativas; las claves viven solo en el keystore.
  PRAEV_CURATOR_ADDRESS: account.optional(),
  PRAEV_RESOLVER_ADDRESS: account.optional(),
  PRAEV_AGENT_ADDRESS: account.optional(),
  // Dirección pública que recibe el patrocinio. No es una clave.
  PRAEV_TREASURY_ADDRESS: account.optional(),
  // Semilla de la cuenta del faucet de testnet (ADR-050). Solo servidor; nunca en código ni logs.
  PRAEV_FAUCET_SECRET: z.string().regex(/^S[A-Z2-7]{55}$/, { message: "semilla Stellar (S…) inválida" }).optional(),
  // Agente de IA (OpenRouter), solo en el servidor y solo desde los scripts del operador.
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  OPENROUTER_MODEL: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Empty strings (e.g. copied from .env.example) count as unset.
 * DATABASE_URL wins; if it is missing, the names the Supabase integration of
 * Vercel creates are used (ADR-054): POSTGRES_URL is the pooled URL (Supavisor,
 * transaction mode) and POSTGRES_URL_NON_POOLING the session URL for scripts.
 */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const cleaned: Record<string, string> = Object.fromEntries(
    Object.entries(source).filter((entry): entry is [string, string] => entry[1] !== undefined && entry[1] !== ""),
  );
  const { POSTGRES_URL, POSTGRES_URL_NON_POOLING, ...rest } = cleaned;
  rest.DATABASE_URL ??= POSTGRES_URL;
  rest.DATABASE_URL_UNPOOLED ??= POSTGRES_URL_NON_POOLING;
  return serverEnvSchema.parse(Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined)));
}

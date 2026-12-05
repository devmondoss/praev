import { describe, expect, it } from "vitest";
import { DEFAULT_TESTNET_RPC_URL, parseServerEnv } from "@/lib/env";
import { HORIZON_TESTNET } from "@/lib/funding";

describe("parseServerEnv", () => {
  it("defaults to testnet and the public testnet RPC", () => {
    const env = parseServerEnv({});
    expect(env.NEXT_PUBLIC_STELLAR_NETWORK).toBe("testnet");
    expect(env.STELLAR_RPC_URL).toBe(DEFAULT_TESTNET_RPC_URL);
    expect(env.DATABASE_URL).toBeUndefined();
  });

  it("treats empty strings as unset", () => {
    expect(parseServerEnv({ DATABASE_URL: "", STELLAR_RPC_URL: "" }).DATABASE_URL).toBeUndefined();
  });

  it("falls back to the Supabase integration variables (ADR-054)", () => {
    const supabase = parseServerEnv({ POSTGRES_URL: "postgres://pooled", POSTGRES_URL_NON_POOLING: "postgres://session" });
    expect(supabase.DATABASE_URL).toBe("postgres://pooled");
    expect(supabase.DATABASE_URL_UNPOOLED).toBe("postgres://session");
    const explicit = parseServerEnv({ DATABASE_URL: "postgres://own", POSTGRES_URL: "postgres://pooled", POSTGRES_URL_NON_POOLING: "" });
    expect(explicit.DATABASE_URL).toBe("postgres://own");
    expect(explicit.DATABASE_URL_UNPOOLED).toBeUndefined();
  });

  it("defaults Horizon to official testnet and rejects mainnet", () => {
    expect(parseServerEnv({}).STELLAR_HORIZON_URL).toBe(HORIZON_TESTNET);
    expect(parseServerEnv({ STELLAR_HORIZON_URL: "" }).STELLAR_HORIZON_URL).toBe(HORIZON_TESTNET);
    expect(() => parseServerEnv({ STELLAR_HORIZON_URL: "https://horizon.stellar.org" })).toThrow(/testnet/);
    expect(() => parseServerEnv({ STELLAR_HORIZON_URL: "https://user:pass@horizon-testnet.stellar.org" })).toThrow(/testnet/);
    expect(() => parseServerEnv({ PRAEV_TREASURY_ADDRESS: "no-es-una-cuenta" })).toThrow(/inválida/);
  });

  it("fails closed on any network other than testnet", () => {
    expect(() => parseServerEnv({ NEXT_PUBLIC_STELLAR_NETWORK: "mainnet" })).toThrow(/testnet/);
    expect(() => parseServerEnv({ NEXT_PUBLIC_STELLAR_NETWORK: "public" })).toThrow();
  });

  it("rejects a malformed RPC URL", () => {
    expect(() => parseServerEnv({ STELLAR_RPC_URL: "not a url" })).toThrow();
  });

  it("validates operator addresses as StrKey accounts", () => {
    const resolver = "GAN5CFF43LTYGVV46YBFD3ICYVWWCXDS2GLI3J3AHF3FQC3ZCR52257G";
    expect(parseServerEnv({ PRAEV_RESOLVER_ADDRESS: resolver }).PRAEV_RESOLVER_ADDRESS).toBe(resolver);
    expect(() => parseServerEnv({ PRAEV_RESOLVER_ADDRESS: "GAN5CFF43" })).toThrow(/inválida/);
    expect(() => parseServerEnv({ PRAEV_AGENT_ADDRESS: "SBADSECRET" })).toThrow();
  });
});

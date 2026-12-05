// Fondos de testnet: lectura de Horizon y petición a Friendbot, con la red inyectada.
import { describe, expect, it, vi } from "vitest";

import { checkFunding, formatXlm, FRIENDBOT_URL, HORIZON_TESTNET, requestTestFunds } from "@/lib/funding";

const ADDRESS = "GBYUBGTESTADDRESSXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXFH4Y";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const asFetch = (impl: (url: string) => Promise<Response>) => vi.fn(impl) as unknown as typeof fetch;

describe("checkFunding", () => {
  it("lee el saldo nativo de una cuenta con fondos", async () => {
    const fetchImpl = asFetch(async () =>
      json(200, { balances: [{ asset_type: "credit_alphanum4", balance: "5.0000000" }, { asset_type: "native", balance: "9999.9999900" }] }),
    );
    await expect(checkFunding(ADDRESS, fetchImpl)).resolves.toEqual({ state: "funded", xlm: "9999.9999900" });
    expect(vi.mocked(fetchImpl).mock.calls[0][0]).toBe(`${HORIZON_TESTNET}/accounts/${ADDRESS}`);
  });

  it("404 significa que la cuenta aún no existe", async () => {
    await expect(checkFunding(ADDRESS, asFetch(async () => json(404, { status: 404 })))).resolves.toEqual({ state: "unfunded" });
  });

  it("cualquier otro fallo es desconocido, nunca «sin fondos»", async () => {
    await expect(checkFunding(ADDRESS, asFetch(async () => json(503, {})))).resolves.toEqual({ state: "unknown" });
    await expect(checkFunding(ADDRESS, asFetch(async () => json(200, { balances: [] })))).resolves.toEqual({ state: "unknown" });
    await expect(checkFunding(ADDRESS, asFetch(async () => json(200, { balances: [{ asset_type: "native", balance: "no" }] })))).resolves.toEqual({ state: "unknown" });
    await expect(
      checkFunding(
        ADDRESS,
        asFetch(async () => {
          throw new TypeError("network");
        }),
      ),
    ).resolves.toEqual({ state: "unknown" });
  });
});

describe("requestTestFunds", () => {
  const FAUCET = "/api/v1/faucet";

  it("si el faucet de praev envía, no toca Friendbot y vuelve a leer el saldo", async () => {
    const calls: string[] = [];
    const fetchImpl = asFetch(async (url) => {
      calls.push(url);
      return url === FAUCET ? json(200, { state: "sent" }) : json(200, { balances: [{ asset_type: "native", balance: "20.0000000" }] });
    });
    await expect(requestTestFunds(ADDRESS, fetchImpl)).resolves.toEqual({ state: "funded", xlm: "20.0000000" });
    expect(calls[0]).toBe(FAUCET);
    expect(calls.some((url) => url.startsWith(FRIENDBOT_URL))).toBe(false);
    expect(calls[1]).toContain("/accounts/");
  });

  it("si el faucet está apagado (503), cae a Friendbot con la dirección", async () => {
    const calls: string[] = [];
    const fetchImpl = asFetch(async (url) => {
      calls.push(url);
      if (url === FAUCET) return json(503, { error: { code: "FAUCET_UNAVAILABLE" } });
      return url.startsWith(FRIENDBOT_URL) ? json(200, { successful: true }) : json(200, { balances: [{ asset_type: "native", balance: "10000.0000000" }] });
    });
    await expect(requestTestFunds(ADDRESS, fetchImpl)).resolves.toEqual({ state: "funded", xlm: "10000.0000000" });
    expect(calls[1]).toBe(`${FRIENDBOT_URL}/?addr=${ADDRESS}`);
    expect(calls[2]).toContain("/accounts/");
  });

  it("si el faucet y Friendbot fallan, el resultado sale de lo que la red diga de la cuenta", async () => {
    const fetchImpl = asFetch(async (url) => {
      if (url === FAUCET || url.startsWith(FRIENDBOT_URL)) throw new TypeError("sin conexión");
      return json(404, {});
    });
    await expect(requestTestFunds(ADDRESS, fetchImpl)).resolves.toEqual({ state: "unfunded" });
  });
});

describe("formatXlm", () => {
  it("muestra dos decimales y deja intacto lo que no es un número", () => {
    expect(formatXlm("9876.54321")).toBe("9,876.54");
    expect(formatXlm("9999.99999")).toBe("10,000.00");
    expect(formatXlm("abc")).toBe("abc");
  });
});

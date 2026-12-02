// Sesión de wallet compartida: estados, conexión en curso única y errores.
import { describe, expect, it, vi } from "vitest";

import type { Funding } from "@/lib/funding";
import { createWalletSession } from "@/lib/wallet-session";

const ADDRESS = "GBYUBGTESTADDRESSXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXFH4Y";

describe("sesión de wallet", () => {
  it("empieza desconectada", () => {
    const session = createWalletSession({ connect: vi.fn(), disconnect: vi.fn() });
    expect(session.getSnapshot()).toEqual({ address: null, connecting: false, error: null, funding: { state: "unknown" }, fundingBusy: false });
  });

  it("conectar guarda la dirección y avisa a quien escucha", async () => {
    const session = createWalletSession({ connect: async () => ADDRESS, disconnect: vi.fn() });
    const listener = vi.fn();
    session.subscribe(listener);
    await expect(session.connect()).resolves.toBe(true);
    expect(session.getSnapshot()).toMatchObject({ address: ADDRESS, connecting: false, error: null });
    expect(listener).toHaveBeenCalled();
  });

  it("un fallo deja el mensaje de la wallet y ninguna dirección", async () => {
    const session = createWalletSession({
      connect: async () => {
        throw new Error("Tu wallet está en otra red.");
      },
      disconnect: vi.fn(),
    });
    await expect(session.connect()).resolves.toBe(false);
    expect(session.getSnapshot()).toMatchObject({ address: null, connecting: false, error: "Tu wallet está en otra red." });
    session.clearError();
    expect(session.getSnapshot().error).toBeNull();
  });

  it("dos toques seguidos comparten una sola conexión", async () => {
    const connect = vi.fn(async () => ADDRESS);
    const session = createWalletSession({ connect, disconnect: vi.fn() });
    const [a, b] = await Promise.all([session.connect(), session.connect()]);
    expect([a, b]).toEqual([true, true]);
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("tras un fallo se puede reintentar", async () => {
    const connect = vi.fn().mockRejectedValueOnce(new Error("rechazado")).mockResolvedValueOnce(ADDRESS);
    const session = createWalletSession({ connect, disconnect: vi.fn() });
    await session.connect();
    await expect(session.connect()).resolves.toBe(true);
    expect(session.getSnapshot().address).toBe(ADDRESS);
    expect(session.getSnapshot().error).toBeNull();
  });

  it("desconectar limpia la dirección aunque la wallet falle al cerrar", async () => {
    const session = createWalletSession({
      connect: async () => ADDRESS,
      disconnect: async () => {
        throw new Error("nada que desconectar");
      },
    });
    await session.connect();
    await session.disconnect();
    expect(session.getSnapshot().address).toBeNull();
  });

  it("el snapshot es estable mientras nada cambia", async () => {
    const session = createWalletSession({ connect: async () => ADDRESS, disconnect: vi.fn() });
    expect(session.getSnapshot()).toBe(session.getSnapshot());
  });
});

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("fondos y recuperación de la sesión", () => {
  it("restaura la dirección recordada sin abrir el selector y lee sus fondos", async () => {
    const connect = vi.fn();
    const checkFunding = vi.fn(async (): Promise<Funding> => ({ state: "funded", xlm: "9999.9999" }));
    const session = createWalletSession({ connect, disconnect: vi.fn(), remembered: () => ADDRESS, checkFunding });
    expect(session.restore()).toBe(true);
    expect(session.getSnapshot().address).toBe(ADDRESS);
    await tick();
    expect(connect).not.toHaveBeenCalled();
    expect(checkFunding).toHaveBeenCalledWith(ADDRESS);
    expect(session.getSnapshot().funding).toEqual({ state: "funded", xlm: "9999.9999" });
    expect(session.getSnapshot().fundingBusy).toBe(false);
  });

  it("sin dirección recordada no restaura nada", () => {
    const session = createWalletSession({ connect: vi.fn(), disconnect: vi.fn(), remembered: () => null });
    expect(session.restore()).toBe(false);
    expect(session.getSnapshot().address).toBeNull();
  });

  it("conectar también relee los fondos", async () => {
    const checkFunding = vi.fn(async (): Promise<Funding> => ({ state: "unfunded" }));
    const session = createWalletSession({ connect: async () => ADDRESS, disconnect: vi.fn(), checkFunding });
    await session.connect();
    await tick();
    expect(session.getSnapshot().funding).toEqual({ state: "unfunded" });
  });

  it("pedir fondos relee el saldo y no se repite mientras hay una petición en curso", async () => {
    let release!: (value: Funding) => void;
    const requestFunds = vi.fn(() => new Promise<Funding>((resolve) => (release = resolve)));
    const session = createWalletSession({
      connect: async () => ADDRESS,
      disconnect: vi.fn(),
      checkFunding: async () => ({ state: "unfunded" }),
      requestFunds,
    });
    await session.connect();
    await tick();
    const first = session.requestFunds();
    expect(session.getSnapshot().fundingBusy).toBe(true);
    void session.requestFunds();
    expect(requestFunds).toHaveBeenCalledTimes(1);
    release({ state: "funded", xlm: "10000.0000" });
    await first;
    expect(session.getSnapshot()).toMatchObject({ funding: { state: "funded", xlm: "10000.0000" }, fundingBusy: false });
  });

  it("un resultado tardío de otra cuenta no pisa a la actual", async () => {
    let release!: (value: Funding) => void;
    const session = createWalletSession({
      connect: async () => ADDRESS,
      disconnect: async () => {},
      remembered: () => ADDRESS,
      checkFunding: () => new Promise<Funding>((resolve) => (release = resolve)),
    });
    session.restore();
    await session.disconnect();
    release({ state: "funded", xlm: "1.0000" });
    await tick();
    expect(session.getSnapshot()).toMatchObject({ address: null, funding: { state: "unknown" } });
  });

  it("un fallo al leer los fondos queda como desconocido, no como «sin fondos»", async () => {
    const session = createWalletSession({
      connect: async () => ADDRESS,
      disconnect: vi.fn(),
      checkFunding: async () => {
        throw new Error("red caída");
      },
    });
    await session.connect();
    await tick();
    expect(session.getSnapshot().funding).toEqual({ state: "unknown" });
  });
});

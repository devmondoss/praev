// Sesión de wallet compartida: estados, conexión en curso única y errores.
import { describe, expect, it, vi } from "vitest";

import { createWalletSession } from "@/lib/wallet-session";

const ADDRESS = "GBYUBGTESTADDRESSXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXFH4Y";

describe("sesión de wallet", () => {
  it("empieza desconectada", () => {
    const session = createWalletSession({ connect: vi.fn(), disconnect: vi.fn() });
    expect(session.getSnapshot()).toEqual({ address: null, connecting: false, error: null });
  });

  it("conectar guarda la dirección y avisa a quien escucha", async () => {
    const session = createWalletSession({ connect: async () => ADDRESS, disconnect: vi.fn() });
    const listener = vi.fn();
    session.subscribe(listener);
    await expect(session.connect()).resolves.toBe(true);
    expect(session.getSnapshot()).toEqual({ address: ADDRESS, connecting: false, error: null });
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
    expect(session.getSnapshot()).toEqual({ address: null, connecting: false, error: "Tu wallet está en otra red." });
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

// Introducción de la primera visita: contenido (incluido el aviso legal) y almacén.
import { describe, expect, it, vi } from "vitest";

import { createOnboardingStore, ONBOARDING_KEY, ONBOARDING_SLIDES } from "@/lib/onboarding";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe("contenido", () => {
  it("el aviso legal está en el último paso, completo", () => {
    const last = ONBOARDING_SLIDES.at(-1)!;
    expect(last.body).toContain("no es una casa de apuestas");
    expect(last.body).toContain("ni reemplaza comunicados oficiales");
    expect(last.body).toContain("DEMO");
    expect(last.body).toContain("Stellar Testnet");
  });

  it("son 4 pasos con id único y sin porcentajes ni cifras inventadas", () => {
    expect(ONBOARDING_SLIDES).toHaveLength(4);
    expect(new Set(ONBOARDING_SLIDES.map((s) => s.id)).size).toBe(4);
    for (const s of ONBOARDING_SLIDES) expect(`${s.title} ${s.body}`).not.toMatch(/%|\d/);
  });
});

describe("almacén", () => {
  it("se abre en la primera visita y no vuelve a abrirse tras cerrar", () => {
    const storage = memoryStorage();
    const store = createOnboardingStore(storage);
    expect(store.isOpen()).toBe(true);
    store.close();
    expect(store.isOpen()).toBe(false);
    expect(storage.getItem(ONBOARDING_KEY)).toBe("1");
    // Una pestaña nueva con la misma marca ya no la muestra.
    expect(createOnboardingStore(storage).isOpen()).toBe(false);
  });

  it("se puede reabrir a pedido y al cerrar vuelve a quedar cerrada", () => {
    const store = createOnboardingStore(memoryStorage({ [ONBOARDING_KEY]: "1" }));
    expect(store.isOpen()).toBe(false);
    store.open();
    expect(store.isOpen()).toBe(true);
    store.close();
    expect(store.isOpen()).toBe(false);
  });

  it("avisa a los suscriptores y deja de avisar al desuscribirse", () => {
    const store = createOnboardingStore(memoryStorage());
    const listener = vi.fn();
    const off = store.subscribe(listener);
    store.close();
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    store.open();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("con almacenamiento roto recuerda el cierre en memoria; sin almacenamiento, también", () => {
    const broken = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("bloqueado");
      },
    };
    for (const storage of [broken, null]) {
      const store = createOnboardingStore(storage);
      expect(store.isOpen()).toBe(true);
      expect(() => store.close()).not.toThrow();
      expect(store.isOpen()).toBe(false);
    }
  });
});

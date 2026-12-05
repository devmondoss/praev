// Introducción a pedido: contenido (incluido el aviso legal) y almacén.
import { describe, expect, it, vi } from "vitest";

import { createOnboardingStore, INTRO_KEY, ONBOARDING_SLIDES } from "@/lib/onboarding";

describe("contenido", () => {
  it("el aviso legal está en el último paso, completo", () => {
    const last = ONBOARDING_SLIDES.at(-1)!;
    expect(last.body).toContain("no es una casa de apuestas");
    expect(last.body).toContain("ni reemplaza comunicados oficiales");
    expect(last.body).toContain("DEMO");
    expect(last.body).toContain("Stellar Testnet");
  });

  it("son tres pasos cortos y no inventan cifras", () => {
    expect(ONBOARDING_SLIDES.map((s) => s.id)).toEqual(["predict", "seal", "resolve"]);
    for (const s of ONBOARDING_SLIDES) {
      expect(`${s.title} ${s.body}`).not.toMatch(/%|\d/);
      expect(s.title.length).toBeLessThanOrEqual(32);
    }
  });
});

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe("almacén", () => {
  it("se abre sola solo en la primera visita y recuerda que ya se vio", () => {
    const storage = memory();
    const first = createOnboardingStore(() => storage);
    expect(first.isOpen()).toBe(false);
    first.openIfFirstVisit();
    expect(first.isOpen()).toBe(true);
    first.close();
    expect(storage.getItem(INTRO_KEY)).not.toBeNull();
    const second = createOnboardingStore(() => storage);
    second.openIfFirstVisit();
    expect(second.isOpen()).toBe(false);
  });

  it("sin almacenamiento, o si falla, no se abre sola", () => {
    const none = createOnboardingStore(() => null);
    none.openIfFirstVisit();
    expect(none.isOpen()).toBe(false);
    const broken = createOnboardingStore(() => ({
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("bloqueado");
      },
    }));
    broken.openIfFirstVisit();
    expect(broken.isOpen()).toBe(false);
    broken.open();
    broken.close();
    expect(broken.isOpen()).toBe(false);
  });

  it("se abre a pedido y al cerrar vuelve a quedar cerrada", () => {
    const store = createOnboardingStore(() => null);
    store.open();
    expect(store.isOpen()).toBe(true);
    store.close();
    expect(store.isOpen()).toBe(false);
  });

  it("avisa a los suscriptores y deja de avisar al desuscribirse", () => {
    const store = createOnboardingStore(() => null);
    const listener = vi.fn();
    const off = store.subscribe(listener);
    store.open();
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    store.close();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

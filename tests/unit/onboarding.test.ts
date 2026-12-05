// Introducción a pedido: contenido (incluido el aviso legal) y almacén.
import { describe, expect, it, vi } from "vitest";

import { createOnboardingStore, ONBOARDING_SLIDES } from "@/lib/onboarding";

describe("contenido", () => {
  it("el aviso legal está en el último paso, completo", () => {
    const last = ONBOARDING_SLIDES.at(-1)!;
    expect(last.body).toContain("no es una casa de apuestas");
    expect(last.body).toContain("ni reemplaza comunicados oficiales");
    expect(last.body).toContain("DEMO");
    expect(last.body).toContain("Stellar Testnet");
  });

  it("la orientación cabe en una pantalla y no inventa cifras", () => {
    expect(ONBOARDING_SLIDES).toHaveLength(1);
    expect(new Set(ONBOARDING_SLIDES.map((s) => s.id)).size).toBe(1);
    for (const s of ONBOARDING_SLIDES) expect(`${s.title} ${s.body}`).not.toMatch(/%|\d/);
  });
});

describe("almacén", () => {
  it("no se abre solo: la primera visita ve el titular y la franja «sin apuestas», no un modal (ADR-046)", () => {
    const store = createOnboardingStore();
    expect(store.isOpen()).toBe(false);
  });

  it("se abre a pedido y al cerrar vuelve a quedar cerrada", () => {
    const store = createOnboardingStore();
    store.open();
    expect(store.isOpen()).toBe(true);
    store.close();
    expect(store.isOpen()).toBe(false);
  });

  it("avisa a los suscriptores y deja de avisar al desuscribirse", () => {
    const store = createOnboardingStore();
    const listener = vi.fn();
    const off = store.subscribe(listener);
    store.open();
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    store.close();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

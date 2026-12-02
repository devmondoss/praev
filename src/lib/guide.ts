/**
 * «Primeros pasos» (01-product/10-onboarding): la tarea siguiente de quien prueba
 * praev por primera vez. Contenido y almacén puros; el componente solo los pinta.
 * Todo se guarda en el navegador de la persona: no hay cuentas ni seguimiento.
 */
import { RECEIPTS_KEY } from "./receipts";

export const GUIDE_KEY = "praev.guide.v1";

export type GuideFlags = { funded: boolean; verified: boolean; dismissed: boolean };
export type GuideStepId = "wallet" | "fund" | "seal" | "verify";

export type GuideStep = {
  id: GuideStepId;
  title: string;
  /** Qué hacer y por qué, en una o dos frases. */
  hint: string;
  cta: string;
  /** Enlace del botón; `null` cuando la acción es conectar la wallet. */
  href: string | null;
  external: boolean;
  done: boolean;
};

export type GuideInput = {
  address: string | null;
  flags: GuideFlags;
  /** Direcciones con al menos un recibo de sellado guardado en este navegador. */
  sealedAddresses: readonly string[];
  /** Pregunta abierta recomendada para practicar (la DEMO primero). */
  practice: { id: string } | null;
  /** Una pregunta ya resuelta para abrir el verificador. */
  verify: { id: string } | null;
};

export const friendbotUrl = (address: string) => `https://friendbot.stellar.org/?addr=${encodeURIComponent(address)}`;

export function guideSteps({ address, flags, sealedAddresses, practice, verify }: GuideInput): GuideStep[] {
  const sealed = sealedAddresses.length > 0;
  return [
    {
      id: "wallet",
      title: "Conecta tu wallet",
      hint: "Usa una wallet de Stellar en modo Testnet. Conectar solo muestra tu dirección: no pedimos tu frase semilla ni se mueve dinero.",
      cta: "Conectar wallet",
      href: null,
      external: false,
      done: address !== null,
    },
    {
      id: "fund",
      title: "Consigue XLM de prueba",
      hint: "Una cuenta nueva está vacía. Friendbot regala XLM de testnet, sin valor real, para pagar la comisión de red. Si ya tienes, sigue al paso siguiente.",
      cta: "Pedir XLM de prueba",
      href: address ? friendbotUrl(address) : null,
      external: true,
      // Quien ya selló una tesis demostró que su cuenta tiene fondos.
      done: flags.funded || sealed,
    },
    {
      id: "seal",
      title: "Sella tu primera tesis",
      hint: "Abre una pregunta, pon tu probabilidad de SÍ y tus fundamentos, y firma en la wallet. Practica con la DEMO: no cuenta en rankings reales.",
      cta: practice ? "Ir a la pregunta" : "Elegir una pregunta",
      href: practice ? `/q/${practice.id}#tu-tesis` : "/#preguntas",
      external: false,
      done: sealed,
    },
    // Sin ninguna pregunta resuelta no hay nada que verificar: el paso no se muestra.
    ...(verify
      ? [
          {
            id: "verify" as const,
            title: "Comprueba una prueba",
            hint: "Abre una pregunta resuelta y verifica en tu navegador que lo publicado coincide con lo anclado en Stellar. No hace falta confiar en praev.",
            cta: "Abrir el verificador",
            href: `/verify/${verify.id}`,
            external: false,
            done: flags.verified,
          },
        ]
      : []),
  ];
}

/** Primer paso pendiente; `null` cuando todo está hecho. */
export function nextStep(steps: readonly GuideStep[]): GuideStep | null {
  return steps.find((step) => !step.done) ?? null;
}

export const EMPTY_FLAGS: GuideFlags = { funded: false, verified: false, dismissed: false };

/** Lee las marcas guardadas; cualquier dato roto vuelve al estado inicial. */
export function parseFlags(raw: string | null): GuideFlags {
  if (!raw) return EMPTY_FLAGS;
  try {
    const value = JSON.parse(raw) as Partial<Record<keyof GuideFlags, unknown>>;
    return {
      funded: value.funded === true,
      verified: value.verified === true,
      dismissed: value.dismissed === true,
    };
  } catch {
    return EMPTY_FLAGS;
  }
}

/** Direcciones únicas que firmaron los recibos guardados por el formulario de tesis. */
export function sealedAddressesFrom(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const receipts = JSON.parse(raw) as Record<string, { forecaster?: unknown } | null>;
    const addresses = Object.values(receipts)
      .map((thesis) => thesis?.forecaster)
      .filter((value): value is string => typeof value === "string");
    return [...new Set(addresses)];
  } catch {
    return [];
  }
}

export type GuideSnapshot = { flags: GuideFlags; sealedAddresses: readonly string[] };

type StorageLike = Pick<Storage, "getItem" | "setItem">;

/**
 * Almacén de la guía sobre `localStorage`. El snapshot es estable mientras los
 * datos guardados no cambien (lo exige useSyncExternalStore). Si el
 * almacenamiento falla, las marcas viven en memoria durante la sesión.
 */
export function createGuideStore(storage: StorageLike | null) {
  let memory: GuideFlags | null = null;
  let cacheKey: string | null = null;
  let cache: GuideSnapshot = { flags: EMPTY_FLAGS, sealedAddresses: [] };
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());

  function readRaw(key: string): string | null {
    try {
      return storage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getSnapshot(): GuideSnapshot {
      const flagsRaw = readRaw(GUIDE_KEY);
      const receiptsRaw = readRaw(RECEIPTS_KEY);
      const key = `${flagsRaw}|${receiptsRaw}|${memory ? JSON.stringify(memory) : ""}`;
      if (key !== cacheKey) {
        cacheKey = key;
        cache = { flags: memory ?? parseFlags(flagsRaw), sealedAddresses: sealedAddressesFrom(receiptsRaw) };
      }
      return cache;
    },
    update(patch: Partial<GuideFlags>) {
      const next = { ...this.getSnapshot().flags, ...patch };
      memory = next;
      try {
        storage?.setItem(GUIDE_KEY, JSON.stringify(next));
        memory = null; // Quedó guardado: la fuente de verdad vuelve a ser el almacenamiento.
      } catch {
        // Sin almacenamiento: vale para esta sesión.
      }
      emit();
    },
  };
}

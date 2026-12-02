"use client";

import { createGuideStore, type GuideSnapshot } from "@/lib/guide";

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // Almacenamiento bloqueado: las marcas viven en memoria.
  }
}

// Un único almacén por pestaña, creado al cargar el módulo en el navegador.
export const guideStore = createGuideStore(browserStorage());

/** También escucha otras pestañas: el evento `storage` solo llega desde ellas. */
export function subscribeGuide(listener: () => void): () => void {
  const off = guideStore.subscribe(listener);
  window.addEventListener("storage", listener);
  return () => {
    off();
    window.removeEventListener("storage", listener);
  };
}

export const getGuideSnapshot = (): GuideSnapshot => guideStore.getSnapshot();
/** En el servidor no hay datos: la guía aparece tras hidratar, sin parpadear a quien ya la ocultó. */
export const getServerGuideSnapshot = (): GuideSnapshot | null => null;

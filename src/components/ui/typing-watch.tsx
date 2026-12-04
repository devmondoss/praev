"use client";

import { useEffect } from "react";

import { isTextEntry } from "@/lib/typing";

/**
 * Marca `<html data-typing="true">` mientras un campo de texto tiene el foco. La barra inferior
 * se oculta con ese atributo (ver `BottomNav`); no renderiza nada.
 */
export function TypingWatch() {
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      if (isTextEntry(document.activeElement as HTMLElement | null)) root.dataset.typing = "true";
      else delete root.dataset.typing;
    };
    // En focusout, activeElement aún es el campo que se deja: se lee tras el cambio de foco.
    const later = () => window.setTimeout(sync, 0);
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", later);
    return () => {
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", later);
      delete root.dataset.typing;
    };
  }, []);
  return null;
}

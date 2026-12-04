"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";

/**
 * Guía breve junto al producto: la lectura va primero y la wallet solo aparece al firmar.
 * El detalle se mantiene plegado para dejar sitio a las preguntas; el enlace del pie lo abre.
 */
export function GettingStarted() {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (window.location.hash === "#primeros-pasos" && detailsRef.current) detailsRef.current.open = true;
  }, []);

  return (
    <section id="primeros-pasos" className="scroll-mt-20 rounded-xl border bg-card">
      <details ref={detailsRef}>
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold">
          <span>Cómo usar PRAEV</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </summary>
        <div className="flex flex-col gap-4 border-t px-4 py-4">
          <p className="text-sm leading-6 text-muted-foreground">
            Puedes leer cualquier pregunta y revisar resultados sin conectar una wallet.
          </p>
          <ol className="grid gap-4 sm:grid-cols-3">
            <li className="flex gap-3 text-sm leading-5">
              <span className="font-semibold text-link">1</span>
              <span><strong>Explora.</strong> Revisa la pregunta, su fecha y la fuente que la resuelve.</span>
            </li>
            <li className="flex gap-3 text-sm leading-5">
              <span className="font-semibold text-link">2</span>
              <span><strong>Pronostica.</strong> Da tu probabilidad y firma con una wallet de Stellar Testnet.</span>
            </li>
            <li className="flex gap-3 text-sm leading-5">
              <span className="font-semibold text-link">3</span>
              <span><strong>Comprueba.</strong> Al cierre, compara los pronósticos con el resultado oficial.</span>
            </li>
          </ol>
        </div>
      </details>
    </section>
  );
}

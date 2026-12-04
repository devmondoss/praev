import { Suspense } from "react";

import { FRAME } from "@/lib/frame";
import { cn } from "@/lib/utils";

import { NavLinks } from "./nav-links";
import { NavList } from "./nav-list";

/** Pestañas fijas abajo, en móvil y en escritorio, dentro del mismo marco que el contenido. */
export function BottomNav() {
  return (
    <nav
      aria-label="Principal"
      className={cn(
        FRAME,
        "fixed inset-x-0 bottom-0 z-40 border-x border-t bg-background pb-[env(safe-area-inset-bottom)]",
        // Con un campo de texto enfocado (teclado abierto) no ocupa pantalla; ver TypingWatch.
        "[html[data-typing=true]_&]:hidden",
      )}
    >
      {/* Con Cache Components, usePathname puede suspender en rutas dinámicas. */}
      <Suspense fallback={<NavList active={null} />}>
        <NavLinks />
      </Suspense>
    </nav>
  );
}

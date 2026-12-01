import { Suspense } from "react";

import { NavLinks } from "./nav-links";
import { NavList } from "./nav-list";

/** Barra flotante solo en móvil: lo principal queda al alcance del pulgar. */
export function BottomNav() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[1.75rem] border bg-card/95 p-1.5 shadow-lg backdrop-blur md:hidden"
    >
      {/* Con Cache Components, usePathname puede suspender en rutas dinámicas. */}
      <Suspense fallback={<NavList active={null} variant="bottom" />}>
        <NavLinks variant="bottom" />
      </Suspense>
    </nav>
  );
}

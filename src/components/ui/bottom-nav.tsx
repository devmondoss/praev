import { Suspense } from "react";

import { NavLinks } from "./nav-links";
import { NavList } from "./nav-list";

/** Barra inferior solo en móvil: lo principal queda al alcance del pulgar. */
export function BottomNav() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {/* Con Cache Components, usePathname puede suspender en rutas dinámicas. */}
      <Suspense fallback={<NavList active={null} variant="bottom" />}>
        <NavLinks variant="bottom" />
      </Suspense>
    </nav>
  );
}

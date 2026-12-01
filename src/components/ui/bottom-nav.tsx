import { Suspense } from "react";

import { NavLinks } from "./nav-links";
import { NavList } from "./nav-list";

/** Pestañas fijas abajo, en móvil y en escritorio, dentro de la columna de 430 px. */
export function BottomNav() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[430px] border-x border-t bg-background pb-[env(safe-area-inset-bottom)]"
    >
      {/* Con Cache Components, usePathname puede suspender en rutas dinámicas. */}
      <Suspense fallback={<NavList active={null} />}>
        <NavLinks />
      </Suspense>
    </nav>
  );
}

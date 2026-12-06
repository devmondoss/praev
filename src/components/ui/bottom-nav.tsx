import { Suspense } from "react";

import { FRAME } from "@/lib/frame";
import { cn } from "@/lib/utils";

import Link from "next/link";

import { NavLinks } from "./nav-links";
import { NavList } from "./nav-list";

/** Pestañas fijas abajo en el teléfono y la tableta; desde `lg` las reemplaza `SideNav` (ADR-057). */
export function BottomNav() {
  return (
    <nav
      aria-label="Principal"
      className={cn(
        FRAME,
        "fixed inset-x-0 bottom-0 z-40 border-x border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden",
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

/** Navegación lateral fija de escritorio: la marca arriba y las cuatro secciones en columna. */
export function SideNav() {
  return (
    <nav aria-label="Principal" className="sticky top-0 hidden h-dvh flex-col gap-6 border-r px-3 py-4 lg:flex">
      <Link href="/" className="flex h-10 items-center px-3 text-2xl font-bold tracking-tight text-foreground">
        praev
        <span className="sr-only"> · inicio</span>
      </Link>
      <Suspense fallback={<NavList active={null} variant="side" />}>
        <NavLinks variant="side" />
      </Suspense>
    </nav>
  );
}

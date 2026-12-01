"use client";

import { usePathname } from "next/navigation";

import { activeNavHref } from "./nav-items";
import { NavList } from "./nav-list";

/** Marca el ítem activo con `aria-current`, no solo con color. */
export function NavLinks({ variant }: { variant: "top" | "bottom" }) {
  return <NavList active={activeNavHref(usePathname())} variant={variant} />;
}

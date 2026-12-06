"use client";

import { usePathname } from "next/navigation";

import { activeNavHref } from "./nav-items";
import { NavList } from "./nav-list";

/** Marca la pestaña activa con `aria-current`, no solo con color. */
export function NavLinks({ variant = "bottom" }: { variant?: "bottom" | "side" }) {
  return <NavList active={activeNavHref(usePathname())} variant={variant} />;
}

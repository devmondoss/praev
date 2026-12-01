import { BookOpen, CirclePlus, Radar, Users, type LucideIcon } from "lucide-react";

/** Navegación principal (docs/01-product/03-navigation.md). */
export const NAV_ITEMS: readonly { href: "/" | "/makers" | "/proponer" | "/methodology"; label: string; icon: LucideIcon }[] =
  [
    { href: "/", label: "Radar", icon: Radar },
    { href: "/makers", label: "Makers", icon: Users },
    { href: "/proponer", label: "Proponer", icon: CirclePlus },
    { href: "/methodology", label: "Metodología", icon: BookOpen },
  ];

export type NavHref = (typeof NAV_ITEMS)[number]["href"];

/** Ítem activo para una ruta: exacto en `/`, por prefijo en el resto. */
export function activeNavHref(pathname: string | null): NavHref | null {
  if (!pathname) return null;
  if (pathname === "/" || pathname.startsWith("/q/")) return "/";
  const match = NAV_ITEMS.find(
    (item) => item.href !== "/" && (pathname === item.href || pathname.startsWith(`${item.href}/`)),
  );
  return match?.href ?? null;
}

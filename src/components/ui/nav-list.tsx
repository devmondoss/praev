import Link from "next/link";

import { cn } from "@/lib/utils";

import { NAV_ITEMS, type NavHref } from "./nav-items";

/**
 * Lista de navegación. `top` va en la cabecera (escritorio). `bottom` es la
 * barra flotante del móvil: solo iconos, y el activo se ensancha con su nombre.
 */
export function NavList({ active, variant }: { active: NavHref | null; variant: "top" | "bottom" }) {
  const bottom = variant === "bottom";
  return (
    <ul className={cn("flex items-center", bottom ? "gap-1.5" : "gap-1")}>
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const current = href === active;
        return (
          <li key={href} className={cn(bottom && (current ? "flex-[2.4]" : "flex-1"), "transition-[flex] duration-200")}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex items-center justify-center gap-2 text-sm font-semibold transition-colors",
                bottom ? "h-14 rounded-2xl" : "h-10 rounded-full px-4",
                current
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {bottom ? <Icon aria-hidden="true" className="size-5 shrink-0" /> : null}
              <span className={cn(bottom && !current && "sr-only")}>{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

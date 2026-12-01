import Link from "next/link";

import { cn } from "@/lib/utils";

import { NAV_ITEMS, type NavHref } from "./nav-items";

/**
 * Lista de navegación. `top` va en la cabecera (escritorio); `bottom` es la
 * barra inferior del móvil, con icono sobre etiqueta y zona táctil completa.
 */
export function NavList({ active, variant }: { active: NavHref | null; variant: "top" | "bottom" }) {
  const bottom = variant === "bottom";
  return (
    <ul className={cn(bottom ? "grid grid-cols-4" : "flex items-center gap-1")}>
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const current = href === active;
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "transition-colors",
                bottom
                  ? "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium"
                  : "inline-flex h-10 items-center rounded-full px-4 text-sm font-medium hover:bg-muted",
                current ? (bottom ? "text-primary" : "bg-secondary text-secondary-foreground") : "text-muted-foreground",
              )}
            >
              {bottom ? (
                <span
                  className={cn(
                    "flex h-7 w-14 items-center justify-center rounded-full transition-colors",
                    current && "bg-secondary",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
              ) : null}
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

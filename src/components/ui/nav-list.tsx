import Link from "next/link";

import { cn } from "@/lib/utils";

import { NAV_ITEMS, type NavHref } from "./nav-items";

/**
 * Pestañas inferiores: una cuadrícula de cuatro celdas con bordes compartidos.
 * La activa se invierte (relleno primary); todas muestran su nombre.
 */
export function NavList({ active, variant = "bottom" }: { active: NavHref | null; variant?: "bottom" | "side" }) {
  if (variant === "side") {
    return (
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const current = href === active;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors",
                  current ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <ul className="grid grid-cols-4 divide-x">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const current = href === active;
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex h-14 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors",
                current ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

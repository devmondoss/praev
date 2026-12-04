import Link from "next/link";

import { cn } from "@/lib/utils";

import { NAV_ITEMS, type NavHref } from "./nav-items";

/**
 * Pestañas inferiores: una cuadrícula de cuatro celdas con bordes compartidos.
 * La activa se invierte (relleno primary); todas muestran su nombre.
 */
export function NavList({ active }: { active: NavHref | null }) {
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
                "flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold uppercase tracking-wider transition-colors",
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

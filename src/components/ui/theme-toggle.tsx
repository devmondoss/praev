"use client";

import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { THEME_KEY } from "@/lib/theme";

/**
 * Alterna claro/oscuro. El tema inicial lo fija el script de layout.tsx antes
 * de pintar (preferencia guardada o la del sistema); los iconos cambian por CSS,
 * así que no hay estado que desincronice la hidratación.
 */
export function ThemeToggle() {
  function toggle() {
    const dark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    } catch {
      // Sin almacenamiento (modo privado): el cambio vale solo para esta visita.
    }
  }

  return (
    <Button type="button" variant="secondary" size="icon" className="rounded-full" onClick={toggle}>
      <Sun aria-hidden="true" className="hidden dark:block" />
      <Moon aria-hidden="true" className="dark:hidden" />
      <span className="sr-only">Cambiar entre tema claro y oscuro</span>
    </Button>
  );
}

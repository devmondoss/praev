import Link from "next/link";
import { Wallet } from "lucide-react";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { NavLinks } from "./nav-links";
import { NavList } from "./nav-list";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-3 px-4 md:px-6">
        <Link href="/" className="rounded-md font-heading text-[26px] font-bold tracking-tight text-foreground">
          praev<span className="text-link">.</span>
          <span className="sr-only"> · inicio</span>
        </Link>
        <Badge variant="outline" className="h-6 gap-1.5 border-warning/40 px-2 text-warning">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
          Testnet
        </Badge>

        {/* En móvil la navegación vive en la barra flotante inferior. */}
        <nav aria-label="Principal" className="mx-2 hidden flex-1 md:block">
          <Suspense fallback={<NavList active={null} variant="top" />}>
            <NavLinks variant="top" />
          </Suspense>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Button
            variant="secondary"
            size="icon"
            className="rounded-full md:w-auto md:px-4"
            disabled
            aria-describedby="wallet-pending"
          >
            <Wallet aria-hidden="true" />
            <span className="sr-only md:not-sr-only">Conectar</span>
          </Button>
          <span id="wallet-pending" className="sr-only">
            La firma con wallet se habilita en el Sprint 2.
          </span>
        </div>
      </div>
    </header>
  );
}

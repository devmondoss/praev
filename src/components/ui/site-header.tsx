import Link from "next/link";
import { Wallet } from "lucide-react";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { NavLinks } from "./nav-links";
import { NavList } from "./nav-list";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-4 px-4 md:h-16 md:px-6">
        <Link href="/" className="rounded-md font-heading text-2xl font-bold tracking-tight text-foreground">
          praev<span className="text-primary">.</span>
          <span className="sr-only"> · inicio</span>
        </Link>

        {/* En móvil la navegación vive en la barra inferior. */}
        <nav aria-label="Principal" className="hidden flex-1 md:block">
          <Suspense fallback={<NavList active={null} variant="top" />}>
            <NavLinks variant="top" />
          </Suspense>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Badge variant="outline" className="h-6 gap-1.5 border-warning/40 px-2 text-warning">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
            Testnet
          </Badge>
          <Button variant="outline" size="sm" disabled aria-describedby="wallet-pending">
            <Wallet aria-hidden="true" />
            Conectar
          </Button>
          <span id="wallet-pending" className="sr-only">
            La firma con wallet se habilita en el Sprint 2.
          </span>
        </div>
      </div>
    </header>
  );
}

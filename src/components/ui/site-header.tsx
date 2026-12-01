import Link from "next/link";
import { Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4">
        <Link href="/" className="flex items-baseline text-xl font-bold tracking-tight text-foreground">
          praev
          <span aria-hidden="true" className="cursor-blink ml-0.5 inline-block h-[0.9em] w-[0.55em] translate-y-[0.1em] bg-link" />
          <span className="sr-only"> · inicio</span>
        </Link>
        <Badge variant="outline" className="h-5 gap-1.5 border-warning/50 px-1.5 text-[10px] uppercase tracking-wider text-warning">
          <span aria-hidden="true" className="size-1.5 bg-warning" />
          Testnet
        </Badge>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Button variant="outline" size="icon" disabled aria-describedby="wallet-pending">
            <Wallet aria-hidden="true" />
            <span className="sr-only">Conectar wallet</span>
          </Button>
          <span id="wallet-pending" className="sr-only">
            La firma con wallet se habilita en el Sprint 2.
          </span>
        </div>
      </div>
    </header>
  );
}

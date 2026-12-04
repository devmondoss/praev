import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { HelpButton } from "@/components/onboarding/onboarding-link";
import { WalletButton } from "@/components/wallet/wallet-button";

import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4">
        <Link href="/" className="tap-44 flex items-baseline text-xl font-bold tracking-tight text-foreground">
          praev
          <span aria-hidden="true" className="cursor-blink ml-0.5 inline-block h-[0.9em] w-[0.55em] translate-y-[0.1em] bg-link" />
          <span className="sr-only"> · inicio</span>
        </Link>
        <Badge variant="outline" className="h-5 gap-1.5 border-warning/50 px-1.5 text-[11px] uppercase tracking-wider text-warning">
          <span aria-hidden="true" className="size-1.5 bg-warning" />
          Testnet
        </Badge>

        <div className="ml-auto flex items-center gap-2">
          <HelpButton />
          <ThemeToggle />
          <WalletButton />
        </div>
      </div>
    </header>
  );
}

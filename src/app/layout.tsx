import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";

import { Onboarding } from "@/components/onboarding/onboarding";
import { BottomNav, SideNav } from "@/components/ui/bottom-nav";
import { SiteFooter } from "@/components/ui/site-footer";
import { SiteHeader } from "@/components/ui/site-header";
import { TypingWatch } from "@/components/ui/typing-watch";
import { WalletBoot } from "@/components/wallet/wallet-boot";
import { FRAME } from "@/lib/frame";
import { SHARE_DESCRIPTION, TAGLINE } from "@/lib/share";
import { THEME_KEY } from "@/lib/theme";
import { cn } from "@/lib/utils";

import "./globals.css";

const mono = JetBrains_Mono({ variable: "--font-mono-main", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: `praev · ${TAGLINE}`, template: "%s · praev" },
  description: SHARE_DESCRIPTION,
  openGraph: { siteName: "praev", type: "website", locale: "es_PE" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f4ee" },
    { media: "(prefers-color-scheme: dark)", color: "#0f100d" },
  ],
  viewportFit: "cover",
};

/** Aplica el tema antes de pintar: preferencia guardada o, si no hay, la del sistema. */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={cn("h-full antialiased", mono.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <a
          href="#contenido"
          className="sr-only rounded-sm bg-card px-4 py-2 text-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]"
        >
          Saltar al contenido
        </a>
        {/* Marco: columna de teléfono (430 px); desde `lg`, app con navegación lateral (ADR-037, ADR-057). */}
        <div className={cn(FRAME, "min-h-dvh border-x bg-background lg:grid lg:grid-cols-[220px_minmax(0,1fr)]")}>
          <SideNav />
          <div className="flex min-h-dvh min-w-0 flex-col">
            <SiteHeader />
            <main id="contenido" tabIndex={-1} className="flex flex-1 flex-col gap-6 px-4 pb-8 pt-5 outline-none lg:px-6">
              {children}
            </main>
            <SiteFooter />
          </div>
        </div>
        <BottomNav />
        <Onboarding />
        <TypingWatch />
        <WalletBoot />
      </body>
    </html>
  );
}

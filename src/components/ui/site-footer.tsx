import Link from "next/link";

import { GuideLink } from "@/components/guide/guide-link";
import { OnboardingLink } from "@/components/onboarding/onboarding-link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t pb-24">
      <nav aria-label="Pie de página" className="px-4 py-5 text-[11px] text-muted-foreground">
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          <li>
            <GuideLink />
          </li>
          <li>
            <OnboardingLink />
          </li>
          <li>
            <Link href="/methodology#fuentes" className="underline underline-offset-4 hover:text-foreground">
              Fuentes
            </Link>
          </li>
          <li>
            <a href="https://github.com/devmondoss/praev" className="underline underline-offset-4 hover:text-foreground">
              Repositorio
            </a>
          </li>
        </ul>
      </nav>
    </footer>
  );
}

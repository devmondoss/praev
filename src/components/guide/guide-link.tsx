"use client";

import Link from "next/link";

/** Pie de página: abre la explicación contextual del recorrido de praev. */
export function GuideLink() {
  return (
    <Link href="/#primeros-pasos" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground">
      Cómo usar praev
    </Link>
  );
}

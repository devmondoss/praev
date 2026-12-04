"use client";

import Link from "next/link";

import { guideStore } from "./guide-store";

/** Pie de página: vuelve a mostrar la guía de primeros pasos aunque se haya ocultado. */
export function GuideLink() {
  return (
    <Link
      href="/#primeros-pasos"
      onClick={() => guideStore.update({ dismissed: false })}
      className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
    >
      Primeros pasos
    </Link>
  );
}

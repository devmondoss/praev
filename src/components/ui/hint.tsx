"use client";

import { CircleHelp } from "lucide-react";
import { Popover } from "radix-ui";

import { GLOSSARY, type GlossaryKey } from "@/lib/glossary";
import { cn } from "@/lib/utils";

/**
 * Botón «?» que abre una explicación corta. Funciona con toque, clic y teclado (Enter/Espacio,
 * Escape cierra), así que sirve también en el teléfono, donde el hover no existe.
 */
export function Hint({ term, className }: { term: GlossaryKey; className?: string }) {
  const entry = GLOSSARY[term];
  return (
    <Popover.Root>
      <Popover.Trigger
        type="button"
        aria-label={`Qué significa: ${entry.term}`}
        className={cn(
          "tap-44 inline-flex size-6 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
          className,
        )}
      >
        <CircleHelp aria-hidden="true" className="size-3.5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={4}
          collisionPadding={12}
          className="z-50 max-w-[min(18rem,calc(100vw-1.5rem))] border bg-card p-3 text-xs leading-5 text-card-foreground shadow-md"
        >
          <p className="mb-1 font-bold uppercase tracking-wider">{entry.term}</p>
          <p className="normal-case tracking-normal text-muted-foreground">{entry.text}</p>
          <Popover.Arrow className="fill-border" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

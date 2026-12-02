"use client";

import { Tabs as TabsPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

export type TabSpec = { id: string; label: string; badge?: string; content: ReactNode };

/**
 * Pestañas de página con la cuadrícula de bordes compartidos. Todos los paneles quedan montados y
 * los inactivos solo se ocultan: así un formulario a medias no se pierde al mirar otra pestaña.
 * La lista se pega bajo la cabecera para poder cambiar de pestaña sin volver arriba.
 */
export function PageTabs({ tabs, defaultTab, label }: { tabs: TabSpec[]; defaultTab?: string; label: string }) {
  return (
    <TabsPrimitive.Root defaultValue={defaultTab ?? tabs[0]?.id} className="flex flex-col gap-4">
      <TabsPrimitive.List
        aria-label={label}
        className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 grid gap-px border bg-border"
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      >
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.id}
            value={tab.id}
            className={cn(
              "flex h-11 items-center justify-center gap-1.5 bg-background px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors",
              "hover:bg-muted hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground",
            )}
          >
            {tab.label}
            {tab.badge ? <span className="font-normal opacity-80">{tab.badge}</span> : null}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {tabs.map((tab) => (
        <TabContent key={tab.id} value={tab.id}>
          {tab.content}
        </TabContent>
      ))}
    </TabsPrimitive.Root>
  );
}

function TabContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content forceMount className={cn("flex flex-col gap-6 outline-none data-[state=inactive]:hidden", className)} {...props} />;
}

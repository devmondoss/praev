/** Cabecera de página compacta: título, una línea de bajada y estado opcional. */
export function PageIntro({ title, lead, status }: { title: string; lead?: string; status?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-[28px] font-bold leading-tight md:text-4xl">{title}</h1>
      {lead ? <p className="max-w-2xl text-[15px] leading-6 text-muted-foreground md:text-base">{lead}</p> : null}
      {status ? (
        <p className="mt-2 w-fit rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">{status}</p>
      ) : null}
    </div>
  );
}

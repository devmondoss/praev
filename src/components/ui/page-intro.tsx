/** Cabecera de página compacta: título, una línea de bajada y estado opcional. */
export function PageIntro({ title, lead, status }: { title: string; lead?: string; status?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-2xl font-bold leading-tight">{title}</h1>
      {lead ? <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{lead}</p> : null}
      {status ? (
        <p className="mt-2 w-fit border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">{status}</p>
      ) : null}
    </div>
  );
}

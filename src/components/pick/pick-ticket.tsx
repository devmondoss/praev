import { explorerTxUrl } from "@/lib/stellar/deployment";
import type { PickTicketModel } from "@/lib/pick-ticket";
import { cn } from "@/lib/utils";

/**
 * Boleto de pick (01-product/09-pick-ticket, ADR-035): talón holográfico con
 * la categoría en grande, línea perforada y talón de papel con la fuente, el
 * cierre, los datos de la tesis, el código de barras del compromiso y el sello.
 * Los colores son los del boleto impreso y no cambian con el tema.
 */
export function PickTicket({ ticket, className }: { ticket: PickTicketModel; className?: string }) {
  const sealed = ticket.state === "sealed";
  const titleId = `pick-${ticket.state}-${ticket.commitment.slice(0, 12)}`;

  return (
    <article
      aria-labelledby={titleId}
      className={cn("pick-ticket mx-auto flex w-full max-w-[340px] flex-col gap-[3px]", className)}
    >
      {/* Talón superior */}
      <div className="pick-ticket-holo pick-ticket-grain relative flex flex-col items-center rounded-[22px] px-6 pb-6 pt-5 text-center ring-1 ring-black/5 shadow-[0_18px_40px_-24px_rgb(0_0_0/0.45)]">
        <PunchHole className="left-4 top-4" />
        <PunchHole className="right-4 top-4" />

        <Emblem />
        <p className="mt-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em]">
          {ticket.demo ? (
            <span className="rounded-[3px] bg-(--ticket-ink) px-1 py-px tracking-[0.08em] text-(--ticket-paper)">
              DEMO
            </span>
          ) : null}
          praev · {sealed ? "Tesis sellada" : "Tesis revelada"}
        </p>

        <div className="relative my-8 flex items-center justify-center" aria-hidden="true">
          <span className={cn("font-extrabold leading-none tracking-[-0.06em]", glyphSize(ticket.glyph))}>
            {ticket.glyph}
          </span>
          <svg
            viewBox="0 0 200 64"
            className="pointer-events-none absolute left-1/2 top-1/2 w-[135%] min-w-56 -translate-x-1/2 -translate-y-1/2"
            fill="none"
          >
            <ellipse cx="100" cy="32" rx="97" ry="20" transform="rotate(-7 100 32)" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </div>

        <p className="text-[13px] font-bold uppercase tracking-[0.08em]">
          <span aria-hidden="true">+ </span>
          {ticket.subtitle}
          <span aria-hidden="true"> +</span>
        </p>

        <h3 id={titleId} className="mt-5 text-pretty text-[11px] font-medium leading-snug">
          {ticket.title}
        </h3>
        <p className="mt-1.5 text-[10px] uppercase tracking-[0.12em] text-(--ticket-ink-soft)">{ticket.place}</p>

        <span aria-hidden="true" className="mt-4 h-[7px] w-24 rounded-full border-[1.5px] border-(--ticket-ink)" />
      </div>

      {/* Talón inferior */}
      <div className="pick-ticket-paper pick-ticket-grain relative rounded-[22px] px-4 pb-4 pt-5 ring-1 ring-black/10 shadow-[0_18px_40px_-24px_rgb(0_0_0/0.45)]">
        <span aria-hidden="true" className="absolute inset-x-3 top-[5px] border-t-[1.5px] border-dashed border-(--ticket-ink)" />

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <div className="relative min-w-0">
            <span aria-hidden="true" className="absolute -left-4 top-0.5 h-5 w-2.5 bg-(--ticket-ink)" />
            <p className="text-[10px] lowercase leading-tight text-(--ticket-ink-soft)">fuente que resuelve</p>
            <p className="truncate text-base font-extrabold uppercase leading-tight">{ticket.source.name}</p>
            <p className="truncate text-[11px] font-bold uppercase leading-tight">{ticket.source.series}</p>

            <div className="mt-3 flex items-end gap-2.5">
              <Label hint="cierre" label="Cierra PET" />
              <time dateTime={ticket.closes.iso} className="text-xl font-extrabold leading-none">
                {ticket.closes.time}
              </time>
            </div>
          </div>

          <p className="flex flex-col items-end text-[32px] font-extrabold leading-[1.05]" aria-label={`Cierra el ${ticket.closes.day} ${ticket.closes.month}`}>
            <span className="flex items-center gap-1.5">
              {ticket.closes.day}
              <DottedColon />
            </span>
            <span className="flex items-center gap-1.5">
              {ticket.closes.month}
              <DottedColon />
            </span>
          </p>
        </div>

        <dl className="relative -mx-1 mt-4 grid grid-cols-2 gap-x-3 gap-y-3.5 border-[1.5px] border-(--ticket-ink) px-3 py-4">
          {ticket.fields.map((field) => (
            <div key={field.key} className="flex min-w-0 items-center gap-2">
              <dt className="w-[3.75rem] shrink-0">
                <Label hint={field.key} label={field.label} />
              </dt>
              <dd className={cn("min-w-0 truncate font-extrabold leading-none", valueSize(field.value))}>
                <span aria-hidden={field.spoken ? true : undefined}>{field.value}</span>
                {field.spoken ? <span className="sr-only">{field.spoken}</span> : null}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 grid grid-cols-[1fr_auto] items-end gap-3">
          <div className="min-w-0">
            <dl className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] uppercase leading-tight">
              {ticket.footer.map((item) => (
                <div key={item.label} className="flex min-w-0 gap-1">
                  <dt className="shrink-0 text-(--ticket-ink-soft)">{item.label}:</dt>
                  <dd className="truncate font-bold">
                    {item.label === "Tx" && ticket.txHash ? (
                      <a
                        href={explorerTxUrl(ticket.txHash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-2"
                      >
                        {item.value}
                        <span className="sr-only"> (prueba en el explorador de Stellar testnet, se abre en otra pestaña)</span>
                      </a>
                    ) : (
                      item.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-2.5 flex items-center gap-2">
              <span aria-hidden="true" className="pick-ticket-checker h-2.5 w-[50px] shrink-0" />
              <Barcode ticket={ticket} />
            </div>
            <p className="mt-2 text-[10px] font-bold uppercase leading-tight tracking-[0.06em]">{ticket.note}</p>
          </div>

          <Stamp />
        </div>
      </div>
    </article>
  );
}

/** Tamaño de la palabra grande según su largo: «FX» enorme, «LLUVIA» todavía cabe. */
function glyphSize(glyph: string): string {
  if (glyph.length <= 2) return "text-[96px]";
  if (glyph.length <= 3) return "text-[80px]";
  if (glyph.length <= 4) return "text-[64px]";
  return "text-[48px]";
}

function valueSize(value: string): string {
  if (value.length <= 2) return "text-[28px]";
  if (value.length <= 4) return "text-lg";
  return "text-sm";
}

/** Etiqueta de dos líneas: clave del esquema arriba, nombre abajo. */
function Label({ hint, label }: { hint: string; label: string }) {
  return (
    <span className="flex flex-col leading-[1.15]">
      <span className="text-[10px] lowercase text-(--ticket-ink-soft)">{hint}</span>
      <span className="text-[10px] font-bold uppercase">{label}</span>
    </span>
  );
}

function PunchHole({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("absolute size-2.5 rounded-full border-[1.5px] border-(--ticket-ink) bg-background", className)}
    />
  );
}

function DottedColon() {
  return (
    <span aria-hidden="true" className="flex flex-col gap-[3px]">
      <span className="size-[5px] bg-(--ticket-ink)" />
      <span className="size-[5px] bg-(--ticket-ink)" />
      <span className="size-[5px] bg-(--ticket-ink)" />
    </span>
  );
}

/** Emblema del talón: órbita con meridianos, la marca de anticipación. */
function Emblem() {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 20" className="h-5 w-16" fill="none" stroke="currentColor" strokeWidth="1.4">
      <ellipse cx="32" cy="10" rx="30" ry="8" />
      <ellipse cx="32" cy="10" rx="9" ry="8" />
      <path d="M32 2v16M2.5 10h59M6 6h52M6 14h52" />
    </svg>
  );
}

function Barcode({ ticket }: { ticket: PickTicketModel }) {
  const last = ticket.bars.at(-1);
  const width = last ? last.x + last.width : 1;
  return (
    <svg
      role="img"
      aria-label={`Compromiso de la tesis ${ticket.commitment}`}
      viewBox={`0 0 ${width} 20`}
      preserveAspectRatio="none"
      className="h-5 min-w-0 flex-1"
    >
      {ticket.bars.map((bar) => (
        <rect key={bar.x} x={bar.x} y="0" width={bar.width} height="20" fill="currentColor" />
      ))}
    </svg>
  );
}

/** Sello circular con esquinas de encuadre, como el del boleto impreso. */
function Stamp() {
  const corner = "absolute size-2.5 border-(--ticket-ink)";
  return (
    <div aria-hidden="true" className="relative grid size-[68px] shrink-0 place-items-center">
      <span className={cn(corner, "left-0 top-0 border-l-[1.5px] border-t-[1.5px]")} />
      <span className={cn(corner, "right-0 top-0 border-r-[1.5px] border-t-[1.5px]")} />
      <span className={cn(corner, "bottom-0 left-0 border-b-[1.5px] border-l-[1.5px]")} />
      <span className={cn(corner, "bottom-0 right-0 border-b-[1.5px] border-r-[1.5px]")} />
      <span className="relative grid size-[50px] place-items-center rounded-full border-[1.5px] border-(--ticket-ink)">
        <svg viewBox="0 0 44 44" className="absolute inset-0 size-full" fill="none" stroke="currentColor" strokeWidth="1.2">
          <ellipse cx="22" cy="22" rx="17" ry="6" transform="rotate(-18 22 22)" />
        </svg>
        <span className="text-[17px] font-extrabold leading-none tracking-[-0.04em]">p.</span>
      </span>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, Loader2, Play, Power, TestTube2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

type Run = { mode: "auto" | "manual" | "dry-run"; startedAt: number; finishedAt: number; ok: boolean; exitCode: number | null; tail: string[] };
type Status = {
  enabled: boolean;
  intervalHours: number;
  running: Run["mode"] | null;
  lastRun: Run | null;
  lastDryRun: Run | null;
  nextRunAt: number | null;
  now: number;
  intervals: number[];
};

const MODE_LABEL: Record<Run["mode"], string> = { auto: "Automática", manual: "Manual", "dry-run": "Simulación" };
const when = (unix: number) => new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", dateStyle: "medium", timeStyle: "short" }).format(new Date(unix * 1000));
const duration = (run: Run) => {
  const s = Math.max(0, run.finishedAt - run.startedAt);
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
};

async function call(method: "GET" | "POST", body?: unknown): Promise<Status> {
  const response = await fetch("/api/internal/ops", {
    method,
    cache: "no-store",
    headers: method === "POST" ? { "content-type": "application/json", "x-praev-ops": "1" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 404) throw new Error("El panel no está habilitado en este servidor (falta PRAEV_LOCAL_OPS=1 o no es local).");
  const json = (await response.json()) as Status & { error?: { message: string } };
  if (!response.ok) throw new Error(json.error?.message ?? `Error ${response.status}`);
  return json;
}

function RunCard({ title, run }: { title: string; run: Run | null }) {
  if (!run) {
    return (
      <section className="flex flex-col gap-1 border p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider">{title}</h3>
        <p className="text-sm text-muted-foreground">Aún no hay ninguna.</p>
      </section>
    );
  }
  return (
    <section className="flex flex-col gap-2 border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider">{title}</h3>
        <Badge variant={run.ok ? "secondary" : "outline"} className={run.ok ? "" : "border-destructive/50 text-destructive"}>
          {run.ok ? (
            <>
              <CheckCircle2 aria-hidden="true" className="size-3" /> Terminó bien
            </>
          ) : (
            <>
              <CircleAlert aria-hidden="true" className="size-3" /> Con errores{run.exitCode !== null ? ` (código ${run.exitCode})` : ""}
            </>
          )}
        </Badge>
        <Badge variant="outline">{MODE_LABEL[run.mode]}</Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        {when(run.startedAt)} (hora de Lima) · duró {duration(run)}
      </p>
      <details className="text-xs">
        <summary className="cursor-pointer font-medium">Ver la salida ({run.tail.length} líneas)</summary>
        <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words bg-muted p-3 font-mono text-[11px] leading-5">{run.tail.join("\n") || "(sin salida)"}</pre>
      </details>
    </section>
  );
}

export function OpsPanel() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmRun, setConfirmRun] = useState(false);
  const running = status?.running ?? null;

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const next = await call("GET");
        if (alive) {
          setStatus(next);
          setError(null);
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "No se pudo leer el estado");
      }
    };
    void load();
    const id = setInterval(load, running ? 3000 : 15000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [running]);

  const act = useCallback(async (body: unknown) => {
    setBusy(true);
    try {
      setStatus(await call("POST", body));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo completar la acción");
    } finally {
      setBusy(false);
    }
  }, []);

  if (!status) {
    return <p role="status" className="text-sm text-muted-foreground">{error ?? "Cargando el estado…"}</p>;
  }

  const due = status.enabled && status.nextRunAt !== null && status.nextRunAt <= status.now;
  const nextText = !status.enabled ? "—" : due ? "ya toca: se ejecuta en el próximo minuto" : `${when(status.nextRunAt!)} (hora de Lima)`;

  return (
    <div className="flex flex-col gap-5">
      <div aria-live="polite" className="flex flex-col gap-1">
        {error ? (
          <p role="alert" className="border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {running ? (
          <p className="flex items-center gap-2 border bg-muted p-3 text-sm font-medium">
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            Ejecutando ({MODE_LABEL[running].toLowerCase()})… puede tardar un par de minutos. No cierres el servidor.
          </p>
        ) : null}
      </div>

      <section aria-labelledby="auto" className="flex flex-col gap-4 border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="auto" className="text-xs font-bold uppercase tracking-wider">
              Ejecución automática
            </h2>
            <p className="text-sm text-muted-foreground">Corre sola mientras esta app esté encendida. Si la apagas, no pasa nada hasta que vuelvas a prenderla.</p>
          </div>
          <Badge variant={status.enabled ? "secondary" : "outline"} className="h-7 px-3 text-xs font-bold">
            {status.enabled ? "ACTIVADA" : "DESACTIVADA"}
          </Badge>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <Button type="button" variant={status.enabled ? "outline" : "default"} disabled={busy} onClick={() => void act({ action: status.enabled ? "disable" : "enable" })}>
            <Power aria-hidden="true" />
            {status.enabled ? "Desactivar" : "Activar"}
          </Button>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="intervalo" className="text-xs">
              Repetir cada
            </Label>
            <select
              id="intervalo"
              value={status.intervalHours}
              disabled={busy}
              onChange={(e) => void act({ action: "set-interval", intervalHours: Number(e.target.value) })}
              className="h-11 border bg-background px-3 text-sm md:h-10"
            >
              {status.intervals.map((h) => (
                <option key={h} value={h}>
                  {h === 1 ? "1 hora" : `${h} horas`}
                </option>
              ))}
            </select>
          </div>
        </div>
        <dl className="grid gap-px border bg-border text-sm sm:grid-cols-2">
          <div className="flex flex-col gap-0.5 bg-background p-3">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Próxima ejecución</dt>
            <dd>{nextText}</dd>
          </div>
          <div className="flex flex-col gap-0.5 bg-background p-3">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Qué hace</dt>
            <dd>Reconcilia con la cadena, resuelve lo vencido y publica preguntas LIVE por delante.</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="manual" className="flex flex-col gap-3 border p-4">
        <h2 id="manual" className="text-xs font-bold uppercase tracking-wider">
          Ahora mismo
        </h2>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" disabled={busy || running !== null} onClick={() => void act({ action: "dry-run" })}>
            <TestTube2 aria-hidden="true" />
            Simular (no firma nada)
          </Button>
          <Button type="button" disabled={busy || running !== null} onClick={() => setConfirmRun(true)}>
            <Play aria-hidden="true" />
            Ejecutar ahora
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Ejecutar firma transacciones en Stellar testnet con las llaves curator y resolver de esta máquina.</p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <RunCard title="Última ejecución" run={status.lastRun} />
        <RunCard title="Última simulación" run={status.lastDryRun} />
      </div>

      <Dialog open={confirmRun} onOpenChange={setConfirmRun}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Ejecutar ahora?</DialogTitle>
            <DialogDescription>
              Va a resolver las preguntas vencidas y publicar las que falten, firmando en testnet con las llaves operativas de esta máquina. Es lo mismo que <code>npm run ops:daily -- --yes</code>.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmRun(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => {
                setConfirmRun(false);
                void act({ action: "run" });
              }}
            >
              Sí, ejecutar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

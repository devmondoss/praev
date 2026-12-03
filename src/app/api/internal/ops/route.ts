import { connection } from "next/server";
import { z } from "zod";

import { OPS_HEADER, rejectOpsRequest } from "@/server/ops/guard";
import { opsScheduler } from "@/server/ops/instance";
import { OpsBusyError } from "@/server/ops/scheduler";
import { OPS_INTERVALS } from "@/server/ops/state";

/**
 * API interna de la operación local (ADR-041): no es parte de la API pública `/api/v1`. Solo responde
 * en la máquina del operador con `PRAEV_LOCAL_OPS=1`; en cualquier otro caso es un 404 sin detalle.
 */
const noStore = { "cache-control": "no-store" };

function rejected(request: Request): Response | null {
  const h = request.headers;
  const reason = rejectOpsRequest(
    {
      method: request.method,
      host: h.get("host"),
      origin: h.get("origin"),
      opsHeader: h.get(OPS_HEADER),
      forwardedFor: h.get("x-forwarded-for"),
    },
    process.env,
  );
  return reason ? new Response(null, { status: 404, headers: noStore }) : null;
}

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("enable") }),
  z.object({ action: z.literal("disable") }),
  z.object({ action: z.literal("set-interval"), intervalHours: z.union([z.literal(1), z.literal(3), z.literal(6), z.literal(12), z.literal(24)]) }),
  z.object({ action: z.literal("run") }),
  z.object({ action: z.literal("dry-run") }),
]);

export async function GET(request: Request) {
  await connection();
  const no = rejected(request);
  if (no) return no;
  return Response.json({ ...opsScheduler().status(), intervals: OPS_INTERVALS }, { headers: noStore });
}

export async function POST(request: Request) {
  await connection();
  const no = rejected(request);
  if (no) return no;
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: { code: "INVALID_INPUT", message: "acción inválida" } }, { status: 400, headers: noStore });
  const scheduler = opsScheduler();
  const action = parsed.data;

  if (action.action === "enable") scheduler.configure({ enabled: true });
  else if (action.action === "disable") scheduler.configure({ enabled: false });
  else if (action.action === "set-interval") scheduler.configure({ intervalHours: action.intervalHours });
  else {
    if (scheduler.status().running) return Response.json({ error: { code: "BUSY", message: "ya hay una ejecución en curso" } }, { status: 409, headers: noStore });
    // La corrida puede tardar minutos: se lanza y el panel consulta el estado.
    scheduler.run(action.action === "run" ? "manual" : "dry-run").catch((error) => {
      if (!(error instanceof OpsBusyError)) console.error("[ops] ejecución fallida:", error instanceof Error ? error.message : error);
    });
  }
  return Response.json({ ...scheduler.status(), intervals: OPS_INTERVALS }, { status: action.action === "run" || action.action === "dry-run" ? 202 : 200, headers: noStore });
}

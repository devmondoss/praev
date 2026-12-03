/**
 * Puerta de la operación local (ADR-041). El panel y su API solo existen en la máquina del
 * operador, con el servidor encendido por él, porque disparan firmas en testnet con las llaves
 * del keystore local. Nunca están disponibles en Vercel ni sin `PRAEV_LOCAL_OPS=1`.
 */
export type OpsEnv = { PRAEV_LOCAL_OPS?: string; VERCEL?: string; NODE_ENV?: string };

export const OPS_HEADER = "x-praev-ops";

/** ¿Está habilitada la operación local en este proceso? */
export function localOpsEnabled(env: OpsEnv): boolean {
  return env.PRAEV_LOCAL_OPS === "1" && !env.VERCEL;
}

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/i;

export type OpsRequestInfo = { method: string; host: string | null; origin: string | null; opsHeader: string | null; forwardedFor: string | null };

const LOOPBACK_IP = /^(127(\.\d{1,3}){3}|::1|::ffff:127(\.\d{1,3}){3})$/i;

/**
 * `null` si la petición es aceptable; si no, el motivo (se responde 404 sin detalle).
 * - Host local (evita DNS rebinding y acceso por nombre de red).
 * - Si trae `x-forwarded-for` (Next lo rellena con la dirección del socket cuando falta), todas las IP deben
 *   ser loopback: un túnel o proxy aporta la IP pública del visitante y se rechaza.
 * - Las acciones (no GET) exigen mismo origen y la cabecera propia, que obliga a un preflight CORS.
 */
export function rejectOpsRequest(info: OpsRequestInfo, env: OpsEnv): string | null {
  if (!localOpsEnabled(env)) return "operación local desactivada";
  if (!info.host || !LOCAL_HOST.test(info.host)) return "host no local";
  if (info.forwardedFor && !info.forwardedFor.split(",").every((ip) => LOOPBACK_IP.test(ip.trim()))) return "petición reenviada desde fuera de esta máquina";
  if (info.method === "GET") return null;
  if (info.opsHeader !== "1") return "falta la cabecera de operación";
  if (!info.origin) return "falta el origen";
  let originHost: string;
  try {
    originHost = new URL(info.origin).host;
  } catch {
    return "origen inválido";
  }
  if (originHost.toLowerCase() !== info.host.toLowerCase()) return "origen distinto";
  return null;
}

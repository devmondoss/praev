import "server-only";

import { defaultRainFixture } from "@/domain/oracle/adapters/fixture";
import { bcrpQuery, isBcrpSeriesUrl, parseBcrp } from "@/domain/oracle/adapters/bcrp";
import { parseSenamhi } from "@/domain/oracle/adapters/senamhi";
import { PRECIPITATION_SCALE, PRECIPITATION_STATIONS } from "@/domain/questions/templates/precipitation";
import { parseFixture } from "@/domain/oracle/adapters/fixture";
import type { Observation } from "@/domain/oracle/rule";
import type { QuestionSpec } from "@/domain/questions/spec";

/** Bytes exactos de una fuente, con lo necesario para citarla en el manifest. */
export type EvidenceItem = { url: string; bytes: Uint8Array; mime: string; retrievedAt: number; label: string };

export type Fetched = { evidence: EvidenceItem[]; observations: Observation[] };

export type FetchContext = {
  now: () => number;
  /** Valores del fixture DEMO (mm, texto decimal); por defecto 12 y 16. */
  demoValues?: string[];
  fetchBytes?: (url: string) => Promise<{ bytes: Uint8Array; mime: string }>;
  /**
   * Registro del operador para una pregunta binaria sin adaptador.
   * 1 = el hecho ocurrió, 0 = no. No sustituye a BCRP ni a SENAMHI.
   */
  manual?: { value: 0 | 1; bytes: Uint8Array; mime: string };
};

/**
 * Solo estas fuentes pueden consultarse: HTTPS y host exacto (ADR-015, 05-data-sources).
 * El catálogo de diciembre 2026 nombra el resto; estar aquí no crea un adaptador.
 */
export const ALLOWED_HOSTS = new Set([
  "api.coingecko.com",
  "busquedas.elperuano.pe",
  "cdn.www.gob.pe",
  "comunicaciones.congreso.gob.pe",
  "datosabiertos.mef.gob.pe",
  "enfen.imarpe.gob.pe",
  "estadisticas.bcrp.gob.pe",
  "fred.stlouisfed.org",
  "horizon.stellar.org",
  "serviciosdigitales.ositran.gob.pe",
  "ultimosismo.igp.gob.pe",
  "wis.senamhi.gob.pe",
  "www.asocem.org.pe",
  "www.coes.org.pe",
  "www.congreso.gob.pe",
  "www.cpc.ncep.noaa.gov",
  "www.defensoria.gob.pe",
  "www.facilito.gob.pe",
  "www.gob.pe",
  "www.sunat.gob.pe",
]);
const MAX_BYTES = 2 * 1024 * 1024;

/** La API del BCRP a veces responde con una página HTML de barrera (≈289 B) en vez del JSON; es transitorio. */
const looksLikeHtml = (bytes: Uint8Array) => /^\s*<(!doctype|html)\b/i.test(new TextDecoder().decode(bytes.subarray(0, 64)));

export async function fetchAllowlisted(
  url: string,
  opts: { attempts?: number; delayMs?: number; fetchImpl?: typeof fetch } = {},
): Promise<{ bytes: Uint8Array; mime: string }> {
  const u = new URL(url);
  if (u.protocol !== "https:" || !ALLOWED_HOSTS.has(u.hostname)) throw new Error(`fuente no permitida: ${u.origin}`);
  const attempts = opts.attempts ?? 5;
  const doFetch = opts.fetchImpl ?? fetch;
  for (let attempt = 1; ; attempt++) {
    const response = await doFetch(url, { signal: AbortSignal.timeout(15_000), redirect: "error", cache: "no-store" });
    if (!response.ok) throw new Error(`la fuente respondió ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > MAX_BYTES) throw new Error("la respuesta de la fuente excede 2 MiB");
    const mime = response.headers.get("content-type")?.split(";")[0] ?? "application/octet-stream";
    // Solo se reintenta la barrera HTML de una fuente que debería dar JSON; nada se interpreta ni se completa.
    const expectsJson = u.pathname.endsWith("/json") || u.pathname.includes("/json/");
    if (expectsJson && looksLikeHtml(bytes)) {
      if (attempt >= attempts) throw new Error(`la fuente devolvió una página HTML en vez de datos tras ${attempts} intentos`);
      await new Promise((resolve) => setTimeout(resolve, (opts.delayMs ?? 1500) * attempt));
      continue;
    }
    return { bytes, mime };
  }
}

/** Fecha local `YYYY-MM-DD` del inicio de la observación en la zona de la pregunta. */
export function localDate(unix: number, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(unix * 1000),
  );
}

async function fetchBcrp(spec: QuestionSpec, ctx: FetchContext): Promise<Fetched> {
  const query = bcrpQuery(spec);
  const { bytes, mime } = await (ctx.fetchBytes ?? fetchAllowlisted)(query.url);
  return {
    evidence: [{ url: query.url, bytes, mime, retrievedAt: ctx.now(), label: `${spec.source.name} · ${spec.source.stationOrSeries}` }],
    observations: parseBcrp(bytes, {
      localDate: query.localDate,
      periodName: query.periodName,
      scale: spec.scale,
      observationStart: spec.observationStart,
      observationEnd: spec.observationEnd,
    }),
  };
}

/** URL de la API OGC de SENAMHI para una estación y un rango (intervalos que se solapan con `[start, end]`). */
export function senamhiUrl(station: { url: string; wigos: string; variable: string }, startUnix: number, endUnix: number): string {
  const iso = (u: number) => new Date(u * 1000).toISOString().replace(".000Z", "Z");
  return `${station.url}?f=json&wigos_station_identifier=${station.wigos}&name=${station.variable}&datetime=${iso(startUnix)}/${iso(endUnix)}&limit=1000`;
}

async function fetchSenamhi(spec: QuestionSpec, ctx: FetchContext): Promise<Fetched> {
  const station = Object.values(PRECIPITATION_STATIONS).find((s) => spec.source.stationOrSeries.startsWith(s.wigos));
  if (!station) throw new Error(`estación desconocida: ${spec.source.stationOrSeries}`);
  const url = senamhiUrl(station, spec.observationStart, spec.observationEnd);
  const { bytes, mime } = await (ctx.fetchBytes ?? fetchAllowlisted)(url);
  return {
    evidence: [{ url, bytes, mime, retrievedAt: ctx.now(), label: `SENAMHI · ${station.label}` }],
    observations: parseSenamhi(bytes, { stationId: station.wigos, variable: station.variable, scale: PRECIPITATION_SCALE }),
  };
}

async function fetchFixture(spec: QuestionSpec, ctx: FetchContext): Promise<Fetched> {
  const fixture = defaultRainFixture(spec.id, spec.observationStart, spec.observationEnd, ctx.demoValues ?? ["12.0", "16.0"]);
  const bytes = new TextEncoder().encode(JSON.stringify(fixture));
  return {
    evidence: [{ url: spec.source.url, bytes, mime: "application/json", retrievedAt: ctx.now(), label: "Simulación técnica, no observación oficial" }],
    observations: parseFixture(bytes, { questionId: spec.id, scale: spec.scale }),
  };
}

/** Adaptador automático, o null si la pregunta queda para el operador. */
export function liveAdapter(spec: QuestionSpec): "bcrp" | "senamhi" | null {
  if (spec.mode !== "LIVE") return null;
  if (isBcrpSeriesUrl(spec.source.url)) return "bcrp";
  if (spec.subcategory === "precipitation" && spec.source.name === "SENAMHI") {
    const station = Object.values(PRECIPITATION_STATIONS).find((s) => spec.source.stationOrSeries.startsWith(s.wigos));
    if (station) return "senamhi";
  }
  return null;
}

/**
 * Pregunta binaria de hecho: escala 1, umbral 0 y unidad `evento (1=sí, 0=no)`.
 * El operador registra 1 si ocurrió y 0 si no; `gt` da SÍ solo con 1.
 */
export function isBinaryEventQuestion(spec: QuestionSpec): boolean {
  return (
    spec.aggregation === "single" &&
    spec.scale === 1 &&
    spec.thresholdScaled === 0 &&
    spec.missingPolicy === "invalidate" &&
    spec.unit.startsWith("evento (1=sí")
  );
}

/** Observación 0/1 que aporta el operador, con el archivo que guardó como evidencia. */
export function manualBinaryFetched(
  spec: QuestionSpec,
  manual: { value: 0 | 1; bytes: Uint8Array; mime: string },
  now: number,
): Fetched {
  if (!isBinaryEventQuestion(spec)) {
    throw new Error("el registro manual 0/1 solo vale para una pregunta binaria de hecho (umbral 0, escala 1)");
  }
  return {
    evidence: [
      {
        url: spec.source.url,
        bytes: manual.bytes,
        mime: manual.mime,
        retrievedAt: now,
        label: `Registro del operador · ${manual.value === 1 ? "sí (1)" : "no (0)"}`,
      },
    ],
    observations: [{ start: spec.observationStart, end: spec.observationEnd, value: manual.value }],
  };
}

/**
 * Elige el adaptador por la spec: una pregunta DEMO siempre usa su fixture
 * etiquetado; una LIVE de la API de series del BCRP usa ese adaptador, sea
 * cual sea la subcategoría; la lluvia SENAMHI de una estación conocida, el suyo.
 * Sin adaptador no se improvisa otra fuente: se falla y queda el registro manual.
 */
export function fetcherFor(spec: QuestionSpec): (spec: QuestionSpec, ctx: FetchContext) => Promise<Fetched> {
  if (spec.mode === "DEMO") {
    if (spec.subcategory === "precipitation") return fetchFixture;
    throw new Error(`no hay fixture DEMO para ${spec.subcategory}`);
  }
  const adapter = liveAdapter(spec);
  if (adapter === "bcrp") return fetchBcrp;
  if (adapter === "senamhi") return fetchSenamhi;
  throw new Error(`sin adaptador de fuente para ${spec.category}/${spec.subcategory} (${spec.country}) en modo LIVE`);
}

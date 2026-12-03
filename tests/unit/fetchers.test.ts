// La API del BCRP alterna a veces una página HTML de barrera con el JSON: se reintenta, nunca se interpreta.
import { describe, expect, it } from "vitest";

import { fetchAllowlisted } from "@/server/oracle/fetchers";

const BCRP_URL = "https://estadisticas.bcrp.gob.pe/estadisticas/series/api/PD04638PD/json/2026-12-02/2026-12-02";
const html = () => new Response("<!DOCTYPE html><html><head><script src=\"/x.js\"></script></head></html>", { headers: { "content-type": "text/html" } });
const json = () => new Response('{"config":{},"periods":[]}', { headers: { "content-type": "application/json; charset=utf-8" } });
const sequence = (...responses: (() => Response)[]) => {
  let calls = 0;
  const fetchImpl = (async () => responses[Math.min(calls++, responses.length - 1)]!()) as unknown as typeof fetch;
  return { fetchImpl, calls: () => calls };
};

describe("fetchAllowlisted", () => {
  it("reintenta la página HTML de barrera y devuelve el JSON cuando llega", async () => {
    const s = sequence(html, html, json);
    const out = await fetchAllowlisted(BCRP_URL, { fetchImpl: s.fetchImpl, delayMs: 0 });
    expect(new TextDecoder().decode(out.bytes)).toContain('"config"');
    expect(out.mime).toBe("application/json");
    expect(s.calls()).toBe(3);
  });

  it("si nunca llega JSON falla tras los intentos y no devuelve nada", async () => {
    const s = sequence(html);
    await expect(fetchAllowlisted(BCRP_URL, { fetchImpl: s.fetchImpl, delayMs: 0, attempts: 3 })).rejects.toThrow(/página HTML.*3 intentos/);
    expect(s.calls()).toBe(3);
  });

  it("no reintenta un error HTTP ni un host no permitido", async () => {
    const down = sequence(() => new Response("x", { status: 503 }));
    await expect(fetchAllowlisted(BCRP_URL, { fetchImpl: down.fetchImpl, delayMs: 0 })).rejects.toThrow(/503/);
    expect(down.calls()).toBe(1);
    await expect(fetchAllowlisted("https://evil.example/json", { fetchImpl: down.fetchImpl })).rejects.toThrow(/no permitida/);
    await expect(fetchAllowlisted("http://estadisticas.bcrp.gob.pe/json", { fetchImpl: down.fetchImpl })).rejects.toThrow(/no permitida/);
  });

  it("no toca una fuente que no es JSON (SENAMHI) aunque su cuerpo parezca HTML", async () => {
    const s = sequence(html);
    const out = await fetchAllowlisted("https://wis.senamhi.gob.pe/oapi/collections/x/items?f=json", { fetchImpl: s.fetchImpl, delayMs: 0 });
    expect(out.bytes.byteLength).toBeGreaterThan(0);
    expect(s.calls()).toBe(1);
  });
});

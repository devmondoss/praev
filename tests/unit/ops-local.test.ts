// ADR-041: operación local. La puerta, el estado, el planificador y la limpieza de la salida.
import { describe, expect, it } from "vitest";

import { localOpsEnabled, OPS_HEADER, rejectOpsRequest, type OpsRequestInfo } from "@/server/ops/guard";
import { createOpsScheduler, OpsBusyError, type OpsRunner, type OpsStore } from "@/server/ops/scheduler";
import { DEFAULT_STATE, nextRunAt, type OpsState, parseOpsState, sanitizeTail } from "@/server/ops/state";

const ON = { PRAEV_LOCAL_OPS: "1" };
const get = (over: Partial<OpsRequestInfo> = {}): OpsRequestInfo => ({ method: "GET", host: "localhost:3480", origin: null, opsHeader: null, forwardedFor: "127.0.0.1", ...over });
const post = (over: Partial<OpsRequestInfo> = {}): OpsRequestInfo => get({ method: "POST", origin: "http://localhost:3480", opsHeader: "1", ...over });

describe("puerta de la operación local", () => {
  it("solo se habilita con PRAEV_LOCAL_OPS=1 y nunca en Vercel", () => {
    expect(localOpsEnabled({})).toBe(false);
    expect(localOpsEnabled({ PRAEV_LOCAL_OPS: "true" })).toBe(false);
    expect(localOpsEnabled(ON)).toBe(true);
    expect(localOpsEnabled({ ...ON, VERCEL: "1" })).toBe(false);
  });

  it("acepta una lectura local y una acción del mismo origen con la cabecera propia", () => {
    expect(rejectOpsRequest(get(), ON)).toBeNull();
    expect(rejectOpsRequest(get({ host: "127.0.0.1:3480" }), ON)).toBeNull();
    expect(rejectOpsRequest(get({ host: "[::1]:3480" }), ON)).toBeNull();
    expect(rejectOpsRequest(post(), ON)).toBeNull();
    expect(OPS_HEADER).toBe("x-praev-ops");
  });

  it("rechaza si está desactivada, el host no es local o la petición viene de fuera de esta máquina", () => {
    expect(rejectOpsRequest(get(), {})).toMatch(/desactivada/);
    expect(rejectOpsRequest(get(), { ...ON, VERCEL: "1" })).toMatch(/desactivada/);
    expect(rejectOpsRequest(get({ host: "192.168.1.20:3480" }), ON)).toMatch(/host/);
    expect(rejectOpsRequest(get({ host: "localhost.evil.com" }), ON)).toMatch(/host/);
    expect(rejectOpsRequest(get({ host: null }), ON)).toMatch(/host/);
    expect(rejectOpsRequest(get({ forwardedFor: "203.0.113.9" }), ON)).toMatch(/fuera de esta máquina/);
    expect(rejectOpsRequest(get({ forwardedFor: "127.0.0.1, 203.0.113.9" }), ON)).toMatch(/fuera de esta máquina/);
    expect(rejectOpsRequest(get({ forwardedFor: "192.168.1.5" }), ON)).toMatch(/fuera de esta máquina/);
    expect(rejectOpsRequest(get({ forwardedFor: "::1" }), ON)).toBeNull();
    expect(rejectOpsRequest(get({ forwardedFor: "::ffff:127.0.0.1" }), ON)).toBeNull();
    expect(rejectOpsRequest(get({ forwardedFor: null }), ON)).toBeNull();
  });

  it("una acción sin cabecera, sin origen o de otro origen se rechaza (CSRF)", () => {
    expect(rejectOpsRequest(post({ opsHeader: null }), ON)).toMatch(/cabecera/);
    expect(rejectOpsRequest(post({ opsHeader: "0" }), ON)).toMatch(/cabecera/);
    expect(rejectOpsRequest(post({ origin: null }), ON)).toMatch(/origen/);
    expect(rejectOpsRequest(post({ origin: "https://evil.com" }), ON)).toMatch(/distinto/);
    expect(rejectOpsRequest(post({ origin: "http://localhost:9999" }), ON)).toMatch(/distinto/);
    expect(rejectOpsRequest(post({ origin: "no es una url" }), ON)).toMatch(/inválido/);
  });
});

describe("estado", () => {
  it("un archivo ausente, roto o inválido vuelve a desactivado", () => {
    expect(parseOpsState(null)).toEqual(DEFAULT_STATE);
    expect(parseOpsState("{no json")).toEqual(DEFAULT_STATE);
    expect(parseOpsState(JSON.stringify({ enabled: true, intervalHours: 5, lastRun: null }))).toEqual(DEFAULT_STATE);
    expect(DEFAULT_STATE.enabled).toBe(false);
  });

  it("lee un estado válido, también el anterior a lastDryRun", () => {
    const ok = parseOpsState(JSON.stringify({ enabled: true, intervalHours: 12, lastRun: null }));
    expect(ok).toMatchObject({ enabled: true, intervalHours: 12, lastDryRun: null });
  });

  it("la próxima corrida: nunca si está apagada, ya si no hubo ninguna, y intervalo desde la última", () => {
    const base: OpsState = { ...DEFAULT_STATE, enabled: true, intervalHours: 6 };
    expect(nextRunAt({ ...base, enabled: false }, 1000)).toBeNull();
    expect(nextRunAt(base, 1000)).toBe(1000);
    const last = { mode: "auto" as const, startedAt: 5000, finishedAt: 5100, ok: true, exitCode: 0, tail: [] };
    expect(nextRunAt({ ...base, lastRun: last }, 6000)).toBe(5000 + 6 * 3600);
  });

  it("la salida pierde colores, líneas vacías, semillas, URLs de base y claves", () => {
    const seed = `S${"A".repeat(55)}`;
    const out = sanitizeTail(`\x1b[32mok\x1b[0m\n\n clave ${seed} fin\nDATABASE postgres://u:p@host/db?x=1\nkey sk-or-v1-abcdefghijklmnop1234\n`);
    expect(out).toEqual(["ok", " clave [clave oculta] fin", "DATABASE [url de base oculta]", "key [clave oculta]"]);
    expect(sanitizeTail(Array.from({ length: 300 }, (_, i) => `l${i}`).join("\n"), 100)).toHaveLength(100);
    expect(sanitizeTail("x".repeat(900))[0]).toHaveLength(400);
  });
});

describe("planificador", () => {
  const memory = (initial: Partial<OpsState> = {}) => {
    let state: OpsState = { ...DEFAULT_STATE, ...initial };
    const store: OpsStore = { read: () => state, write: (s) => void (state = s) };
    return { store, get: () => state };
  };
  const clock = (start: number) => {
    let t = start;
    return { now: () => t, set: (n: number) => void (t = n) };
  };
  const ok: OpsRunner = async () => ({ ok: true, exitCode: 0, tail: ["listo"] });

  it("desactivado no corre nunca; activado corre al primer tick y luego espera el intervalo", async () => {
    const m = memory();
    const c = clock(10_000);
    let calls = 0;
    const s = createOpsScheduler({ store: m.store, runner: async (mode) => (calls++, ok(mode)), now: c.now });
    expect(await s.tick()).toBe(false);
    s.configure({ enabled: true, intervalHours: 6 });
    expect(await s.tick()).toBe(true);
    expect(calls).toBe(1);
    expect(m.get().lastRun).toMatchObject({ mode: "auto", ok: true, startedAt: 10_000 });
    c.set(10_000 + 6 * 3600 - 1);
    expect(await s.tick()).toBe(false);
    c.set(10_000 + 6 * 3600);
    expect(await s.tick()).toBe(true);
    expect(calls).toBe(2);
  });

  it("un fallo cuenta como intento: no se reintenta en bucle", async () => {
    const m = memory({ enabled: true });
    const c = clock(1);
    let calls = 0;
    const s = createOpsScheduler({ store: m.store, runner: async () => (calls++, { ok: false, exitCode: 1, tail: ["falló"] }), now: c.now });
    await s.tick();
    await s.tick();
    expect(calls).toBe(1);
    expect(m.get().lastRun).toMatchObject({ ok: false, exitCode: 1 });
  });

  it("si el runner lanza, queda registrado como fallo y el planificador sigue vivo", async () => {
    const m = memory({ enabled: true });
    const s = createOpsScheduler({ store: m.store, runner: async () => Promise.reject(new Error("boom")), now: () => 5 });
    await expect(s.tick()).resolves.toBe(true);
    expect(m.get().lastRun).toMatchObject({ ok: false, exitCode: null, tail: ["boom"] });
    expect(s.status().running).toBeNull();
  });

  it("solo una ejecución a la vez", async () => {
    const m = memory();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const s = createOpsScheduler({ store: m.store, runner: async () => (await gate, { ok: true, exitCode: 0, tail: [] }), now: () => 1 });
    const first = s.run("manual");
    expect(s.status().running).toBe("manual");
    await expect(s.run("dry-run")).rejects.toBeInstanceOf(OpsBusyError);
    expect(await s.tick()).toBe(false);
    release();
    await first;
    expect(s.status().running).toBeNull();
  });

  it("una simulación se guarda aparte y no adelanta ni retrasa la corrida del día", async () => {
    const m = memory({ enabled: true });
    const s = createOpsScheduler({ store: m.store, runner: ok, now: () => 100 });
    await s.run("dry-run");
    expect(m.get().lastRun).toBeNull();
    expect(m.get().lastDryRun).toMatchObject({ mode: "dry-run" });
    expect(s.status().nextRunAt).toBe(100);
    await s.run("manual");
    expect(m.get().lastRun).toMatchObject({ mode: "manual" });
  });

  it("configurar no toca la última corrida", () => {
    const last = { mode: "auto" as const, startedAt: 1, finishedAt: 2, ok: true, exitCode: 0, tail: [] };
    const m = memory({ lastRun: last });
    const s = createOpsScheduler({ store: m.store, runner: ok, now: () => 3 });
    const status = s.configure({ enabled: true, intervalHours: 24 });
    expect(status).toMatchObject({ enabled: true, intervalHours: 24, lastRun: last });
  });
});

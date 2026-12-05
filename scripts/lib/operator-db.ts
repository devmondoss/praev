/**
 * Conexión de los scripts del operador.
 *
 * Por defecto sigue siendo postgres.js (TCP, normalmente el puerto 5432).
 * Con `PRAEV_DB_HTTP=1`, o cuando ese puerto no responde en un host que no es
 * local, se usa `@neondatabase/serverless` por el puerto 443.
 *
 * El driver HTTPS (`neon()`) no sostiene una transacción interactiva, y tanto
 * `db:migrate` como la reconciliación de `ops:daily` la necesitan. Este modo
 * abre un `Client` del mismo paquete: habla con Neon por WebSocket sobre TLS
 * 443 y nunca abre el 5432.
 */
import net from "node:net";

import { Client } from "@neondatabase/serverless";
import postgres from "postgres";

import { type Db, postgresDb } from "@/server/db/sql";

export type ScriptDb = Db & {
  /** Varias sentencias sin parámetros (un archivo de migración). */
  exec(sqlText: string): Promise<void>;
};

export type OperatorDb = {
  db: ScriptDb;
  driver: "postgres" | "neon";
  end(): Promise<void>;
};

export function chooseDriver(input: { http: boolean; local: boolean; port: number; reachable: boolean }): "postgres" | "neon" {
  if (input.http) return "neon";
  if (!input.local && input.port === 5432 && !input.reachable) return "neon";
  return "postgres";
}

export function tcpReachable(host: string, port: number, timeoutMs = 4_000): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const finish = (ok: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

function isNetworkError(error: unknown): boolean {
  const codes = new Set(["CONNECT_TIMEOUT", "CONNECTION_CLOSED", "ECONNREFUSED", "ECONNRESET", "ENETUNREACH", "EHOSTUNREACH", "ETIMEDOUT", "EAI_AGAIN"]);
  const seen = new Set<unknown>();
  const walk = (value: unknown): boolean => {
    if (!value || typeof value !== "object" || seen.has(value)) return false;
    seen.add(value);
    const err = value as { code?: string; errors?: unknown[]; cause?: unknown };
    if (err.code && codes.has(err.code)) return true;
    if (Array.isArray(err.errors) && err.errors.some(walk)) return true;
    return err.cause ? walk(err.cause) : false;
  };
  return walk(error);
}

function pgValue(value: unknown): unknown {
  return value instanceof Uint8Array && !Buffer.isBuffer(value) ? Buffer.from(value) : value;
}

function wrapPostgres(sql: postgres.Sql): ScriptDb {
  const db = postgresDb(sql);
  return {
    query: db.query.bind(db),
    async exec(sqlText) {
      await sql.unsafe(sqlText);
    },
    async transaction<R>(fn: (tx: Db) => Promise<R>): Promise<R> {
      return sql.begin(async (tx) => {
        const nested: ScriptDb = {
          async query(text, params = []) {
            const rows = await tx.unsafe(text, params as never[]);
            return rows as never;
          },
          async exec(sqlText) {
            await tx.unsafe(sqlText);
          },
          transaction() {
            return Promise.reject(new Error("transacción anidada no soportada"));
          },
        };
        return fn(nested);
      }) as Promise<R>;
    },
  };
}

function wrapNeon(client: Client): ScriptDb {
  const query = async <T extends object>(text: string, params: readonly unknown[] = []) => {
    const result = await client.query(text, params.map(pgValue));
    return result.rows as T[];
  };
  return {
    query,
    async exec(sqlText) {
      // Sin lista de parámetros: protocolo simple, así un archivo con varias sentencias (003_payments.sql) se aplica entero.
      await client.query(sqlText);
    },
    async transaction(fn) {
      await client.query("BEGIN");
      try {
        const nested: ScriptDb = {
          query,
          async exec(sqlText) {
            await client.query(sqlText);
          },
          transaction() {
            return Promise.reject(new Error("transacción anidada no soportada"));
          },
        };
        const result = await fn(nested);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      }
    },
  };
}

async function openNeon(url: string): Promise<OperatorDb> {
  const client = new Client({ connectionString: url, connectionTimeoutMillis: 15_000 });
  await client.connect();
  return { db: wrapNeon(client), driver: "neon", end: () => client.end() };
}

function databasePort(url: URL): number {
  if (url.port !== "") return Number(url.port);
  return 5432;
}

/** Abre la base. No imprime la URL: trae la contraseña. */
export async function openOperatorDb(url: string): Promise<OperatorDb> {
  const parsed = new URL(url);
  const local = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  const port = databasePort(parsed);
  const http = process.env.PRAEV_DB_HTTP === "1";
  const reachable = http || port !== 5432 || local ? true : await tcpReachable(parsed.hostname, port);
  if (chooseDriver({ http, local, port, reachable }) === "neon") {
    if (!http) console.error(`puerto 5432 inalcanzable en ${parsed.hostname}; usando @neondatabase/serverless por el puerto 443`);
    return openNeon(url);
  }

  const sql = postgres(url, { max: 1, ssl: local ? false : "require", onnotice: () => {}, connect_timeout: 8 });
  try {
    await sql`select 1`;
  } catch (error) {
    await sql.end({ timeout: 1 }).catch(() => {});
    if (!local && isNetworkError(error)) {
      console.error("postgres.js no pudo conectar; usando @neondatabase/serverless por el puerto 443");
      return openNeon(url);
    }
    throw error;
  }
  return { db: wrapPostgres(sql), driver: "postgres", end: () => sql.end() };
}

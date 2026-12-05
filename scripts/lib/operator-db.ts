/**
 * Conexión de los scripts del operador: postgres.js por TCP.
 *
 * Con Supabase (ADR-054) los scripts usan la URL de sesión de Supavisor
 * (`DATABASE_URL_UNPOOLED` o `POSTGRES_URL_NON_POOLING`, puerto 5432): sostiene
 * la transacción interactiva y el candado consultivo que necesitan
 * `db:migrate` y la reconciliación de `ops:daily`.
 */
import postgres from "postgres";

import { type Db, postgresDb } from "@/server/db/sql";

export type ScriptDb = Db & {
  /** Varias sentencias sin parámetros (un archivo de migración). */
  exec(sqlText: string): Promise<void>;
};

export type OperatorDb = {
  db: ScriptDb;
  end(): Promise<void>;
};

/** TLS obligatorio fuera de la máquina local; sin TLS contra el Postgres de Docker. */
export function operatorSsl(url: string): false | "require" {
  const { hostname } = new URL(url);
  return hostname === "localhost" || hostname === "127.0.0.1" ? false : "require";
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

/** Abre la base. No imprime la URL: trae la contraseña. */
export async function openOperatorDb(url: string): Promise<OperatorDb> {
  const sql = postgres(url, { max: 1, ssl: operatorSsl(url), onnotice: () => {}, connect_timeout: 10 });
  try {
    await sql`select 1`;
  } catch (error) {
    await sql.end({ timeout: 1 }).catch(() => {});
    throw error;
  }
  return { db: wrapPostgres(sql), end: () => sql.end() };
}

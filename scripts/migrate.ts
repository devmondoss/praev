/**
 * Applies db/migrations/NNN_name.sql in order, each in its own transaction,
 * and records a SHA-256 checksum so an applied file can never change silently.
 * Usage: npm run db:migrate
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { parseServerEnv } from "../src/lib/env";
import { MIGRATION_FILE, planMigrations } from "../src/server/db/migrations";
import { openOperatorDb, type ScriptDb } from "./lib/operator-db";

const LOCK_ID = 7_310_001; // arbitrary advisory lock id for praev migrations

async function main() {
  loadEnvConfig(process.cwd());
  const env = parseServerEnv(process.env);
  const url = env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL (o DATABASE_URL_UNPOOLED)");

  const handle = await openOperatorDb(url);
  try {
    const dir = path.join(process.cwd(), "db", "migrations");
    const names = (await readdir(dir)).filter((n) => MIGRATION_FILE.test(n));
    const files = await Promise.all(
      names.map(async (name) => ({ name, sql: await readFile(path.join(dir, name), "utf8") })),
    );

    await handle.db.query(`select pg_advisory_lock($1)`, [LOCK_ID]);
    await handle.db.exec(`create table if not exists schema_migrations (
      name text primary key,
      checksum text not null check (checksum ~ '^[0-9a-f]{64}$'),
      applied_at timestamptz not null default now()
    )`);
    const applied = await handle.db.query<{ name: string; checksum: string }>(`select name, checksum from schema_migrations`);
    const pending = planMigrations(files, applied);

    if (pending.length === 0) {
      console.log(`Base de datos al día (${applied.length} migraciones aplicadas).`);
      return;
    }
    for (const migration of pending) {
      await handle.db.transaction(async (tx) => {
        await (tx as ScriptDb).exec(migration.sql);
        await tx.query(`insert into schema_migrations (name, checksum) values ($1, $2)`, [migration.name, migration.checksum]);
      });
      console.log(`Aplicada ${migration.name}`);
    }
  } finally {
    await handle.db.query(`select pg_advisory_unlock($1)`, [LOCK_ID]).catch(() => {});
    await handle.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

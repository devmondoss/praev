/**
 * Applies db/migrations/NNN_name.sql in order, each in its own transaction,
 * and records a SHA-256 checksum so an applied file can never change silently.
 * Usage: npm run db:migrate
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { parseServerEnv } from "../src/lib/env";
import { applyMigrations, MIGRATION_FILE, type MigrationDb } from "../src/server/db/migrations";
import { openOperatorDb } from "./lib/operator-db";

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

    // ScriptDb ejecuta `exec` dentro de la transacción; el tipo de `Db.transaction` no lo declara.
    const result = await applyMigrations(handle.db as unknown as MigrationDb, files);
    if (result.ran.length === 0) {
      console.log(`Base de datos al día (${result.applied} migraciones aplicadas).`);
      return;
    }
    for (const name of result.ran) console.log(`Aplicada ${name}`);
  } finally {
    await handle.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

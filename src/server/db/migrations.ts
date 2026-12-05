import { createHash } from "node:crypto";

export const MIGRATION_FILE = /^(\d{3})_[a-z0-9_]+\.sql$/;

export type MigrationFile = { name: string; sql: string };
export type AppliedMigration = { name: string; checksum: string };
export type PlannedMigration = MigrationFile & { checksum: string };

export function checksum(sql: string): string {
  return createHash("sha256").update(sql, "utf8").digest("hex");
}

/**
 * Decides which migrations still need to run. Refuses to continue if an
 * applied file changed, disappeared, or a new file sorts before an applied one.
 */
export function planMigrations(files: MigrationFile[], applied: AppliedMigration[]): PlannedMigration[] {
  for (const file of files) {
    if (!MIGRATION_FILE.test(file.name)) throw new Error(`Nombre de migración inválido: ${file.name}`);
  }
  const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name));
  const numbers = sorted.map((f) => f.name.slice(0, 3));
  const duplicate = numbers.find((n, i) => numbers.indexOf(n) !== i);
  if (duplicate) throw new Error(`Número de migración duplicado: ${duplicate}`);

  const byName = new Map(sorted.map((f) => [f.name, f]));
  for (const done of applied) {
    const file = byName.get(done.name);
    if (!file) throw new Error(`La migración aplicada ${done.name} ya no existe`);
    if (checksum(file.sql) !== done.checksum) throw new Error(`La migración aplicada ${done.name} fue modificada`);
  }

  const appliedNames = new Set(applied.map((a) => a.name));
  const lastApplied = [...appliedNames].sort().at(-1);
  const pending = sorted.filter((f) => !appliedNames.has(f.name));
  if (lastApplied && pending.some((f) => f.name < lastApplied)) {
    throw new Error(`Hay una migración nueva anterior a ${lastApplied}; renumérala`);
  }
  return pending.map((f) => ({ ...f, checksum: checksum(f.sql) }));
}

/** Lo que `db:migrate` necesita de la conexión del operador (postgres.js). */
export interface MigrationDb {
  query<T extends object>(text: string, params?: readonly unknown[]): Promise<T[]>;
  /** SQL sin parámetros: puede traer varias sentencias. */
  exec(sql: string): Promise<void>;
  transaction<R>(fn: (tx: MigrationDb) => Promise<R>): Promise<R>;
}

const LOCK_ID = 7_310_001;

const SCHEMA_MIGRATIONS = `create table if not exists schema_migrations (
      name text primary key,
      checksum text not null check (checksum ~ '^[0-9a-f]{64}$'),
      applied_at timestamptz not null default now()
    )`;

/** Cierra la tabla a la Data API de Supabase (ADR-054); es idempotente. */
const SCHEMA_MIGRATIONS_RLS = `alter table schema_migrations enable row level security`;

/**
 * Aplica en orden las migraciones que faltan. Cada archivo va entero en una
 * transacción, con una sola consulta sin parámetros, así `003_payments.sql`
 * (varias sentencias) entra completo en la transacción.
 */
export async function applyMigrations(db: MigrationDb, files: MigrationFile[]): Promise<{ applied: number; ran: string[] }> {
  await db.query(`select pg_advisory_lock($1)`, [LOCK_ID]);
  try {
    await db.exec(SCHEMA_MIGRATIONS);
    await db.exec(SCHEMA_MIGRATIONS_RLS);
    const applied = await db.query<{ name: string; checksum: string }>(`select name, checksum from schema_migrations`);
    const pending = planMigrations(files, applied);
    const ran: string[] = [];
    for (const migration of pending) {
      await db.transaction(async (tx) => {
        await tx.exec(migration.sql);
        await tx.query(`insert into schema_migrations (name, checksum) values ($1, $2)`, [migration.name, migration.checksum]);
      });
      ran.push(migration.name);
    }
    return { applied: applied.length, ran };
  } finally {
    await db.query(`select pg_advisory_unlock($1)`, [LOCK_ID]).catch(() => {});
  }
}

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";
import { applyMigrations, checksum, MIGRATION_FILE, planMigrations, type MigrationDb } from "@/server/db/migrations";

const a = { name: "001_initial.sql", sql: "create table a (id int);" };
const b = { name: "002_more.sql", sql: "create table b (id int);" };

describe("planMigrations", () => {
  it("returns every file in order on an empty database", () => {
    expect(planMigrations([b, a], []).map((m) => m.name)).toEqual(["001_initial.sql", "002_more.sql"]);
  });

  it("skips applied migrations whose checksum matches", () => {
    const pending = planMigrations([a, b], [{ name: a.name, checksum: checksum(a.sql) }]);
    expect(pending.map((m) => m.name)).toEqual(["002_more.sql"]);
  });

  it("refuses an applied migration that was edited", () => {
    expect(() => planMigrations([{ ...a, sql: "drop table a;" }], [{ name: a.name, checksum: checksum(a.sql) }])).toThrow(
      /modificada/,
    );
  });

  it("refuses an applied migration that disappeared", () => {
    expect(() => planMigrations([b], [{ name: a.name, checksum: checksum(a.sql) }])).toThrow(/ya no existe/);
  });

  it("refuses a new file numbered before the last applied one", () => {
    const late = { name: "001_late.sql", sql: "select 1;" };
    expect(() => planMigrations([a, b, late], [{ name: b.name, checksum: checksum(b.sql) }, { name: a.name, checksum: checksum(a.sql) }])).toThrow();
  });

  it("rejects bad names and duplicate numbers", () => {
    expect(() => planMigrations([{ name: "initial.sql", sql: "" }], [])).toThrow(/inválido/);
    expect(() => planMigrations([a, { name: "001_other.sql", sql: "" }], [])).toThrow(/duplicado/);
  });
});

describe("applyMigrations con los archivos reales", () => {
  it("aplica 003_payments.sql entero, como un archivo de varias sentencias (exec sin parámetros)", async () => {
    const dir = path.resolve(__dirname, "../../db/migrations");
    const names = (await readdir(dir)).filter((name) => MIGRATION_FILE.test(name));
    const files = await Promise.all(names.map(async (name) => ({ name, sql: await readFile(path.join(dir, name), "utf8") })));
    const executed: { sql: string; params?: readonly unknown[] }[] = [];
    const recorded: { name: string; checksum: string }[] = [];
    const db: MigrationDb = {
      async query(text, params) {
        if (text.startsWith("select name, checksum")) return recorded as never;
        executed.push({ sql: text, params });
        return [] as never;
      },
      async exec(sql) {
        executed.push({ sql });
      },
      async transaction(fn) {
        return fn(db);
      },
    };

    const first = await applyMigrations(db, files);
    expect(first.ran).toEqual(["001_initial.sql", "002_json_objects.sql", "003_payments.sql", "004_row_level_security.sql"]);
    const payments = executed.filter((call) => call.sql.includes("CREATE TABLE payments"));
    expect(payments).toHaveLength(1);
    expect(payments[0]!.params).toBeUndefined();
    expect(payments[0]!.sql).toContain("tx_intents_action_check");
    expect(payments[0]!.sql).toContain("'payment'");

    recorded.push(...first.ran.map((name) => ({ name, checksum: checksum(files.find((file) => file.name === name)!.sql) })));
    executed.length = 0;
    const second = await applyMigrations(db, files);
    expect(second.ran).toEqual([]);
    expect(executed.some((call) => call.sql.includes("CREATE TABLE payments"))).toBe(false);
  });

  it("activa RLS en cada tabla que crean las migraciones (ADR-054)", async () => {
    const dir = path.resolve(__dirname, "../../db/migrations");
    const names = (await readdir(dir)).filter((name) => MIGRATION_FILE.test(name));
    const sql = (await Promise.all(names.map((name) => readFile(path.join(dir, name), "utf8")))).join("\n");
    const created = [...sql.matchAll(/CREATE TABLE (\w+)/gi)].map((m) => m[1]!.toLowerCase());
    const secured = new Set([...sql.matchAll(/ALTER TABLE (\w+) ENABLE ROW LEVEL SECURITY/gi)].map((m) => m[1]!.toLowerCase()));
    expect(created.length).toBeGreaterThan(10);
    expect(created.filter((table) => !secured.has(table))).toEqual([]);
    const runner = await readFile(path.resolve(__dirname, "../../src/server/db/migrations.ts"), "utf8");
    expect(runner).toContain("alter table schema_migrations enable row level security");
  });
});

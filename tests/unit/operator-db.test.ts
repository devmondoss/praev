import { describe, expect, it } from "vitest";

import { operatorSsl } from "../../scripts/lib/operator-db";

describe("conexión de la base del operador", () => {
  it("exige TLS fuera de la máquina local y no contra el Postgres de Docker", () => {
    expect(operatorSsl("postgres://u:p@aws-0-us-east-1.pooler.supabase.com:5432/postgres")).toBe("require");
    expect(operatorSsl("postgres://u:p@aws-0-us-east-1.pooler.supabase.com:6543/postgres")).toBe("require");
    expect(operatorSsl("postgres://praev:x@127.0.0.1:5432/praev")).toBe(false);
    expect(operatorSsl("postgres://praev:x@localhost:5432/praev")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

import { chooseDriver } from "../../scripts/lib/operator-db";

describe("driver de la base del operador", () => {
  it("usa postgres.js salvo bandera o puerto 5432 inalcanzable fuera de localhost", () => {
    expect(chooseDriver({ http: false, local: false, port: 5432, reachable: true })).toBe("postgres");
    expect(chooseDriver({ http: false, local: true, port: 5432, reachable: false })).toBe("postgres");
    expect(chooseDriver({ http: true, local: true, port: 5432, reachable: true })).toBe("neon");
    expect(chooseDriver({ http: false, local: false, port: 5432, reachable: false })).toBe("neon");
    expect(chooseDriver({ http: false, local: false, port: 6543, reachable: false })).toBe("postgres");
  });
});
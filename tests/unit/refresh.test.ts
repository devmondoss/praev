// Reconciliación bajo demanda: solo quien reclama la actualización la ejecuta,
// un fallo del RPC no rompe la lectura y lo fresco no vuelve a consultar.
import { beforeEach, describe, expect, it } from "vitest";

import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { refreshIfStale } from "@/server/chain/refresh";
import { ensureDeployment } from "@/server/db/deployments";
import type { Db } from "@/server/db/sql";
import { advanceSyncState, getSyncState } from "@/server/db/sync";

import { cursorAt, pagedSource } from "../helpers/chain";
import { migratedDb } from "../helpers/pglite";

let db: Db;
let deploymentId: string;

beforeEach(async () => {
  db = await migratedDb();
  deploymentId = await ensureDeployment(db, DEPLOYMENT);
});

const old = (seconds: number) =>
  db.query(`update sync_state set updated_at = now() - make_interval(secs => $1::integer) where deployment_id = $2::uuid`, [seconds, deploymentId]);

describe("refreshIfStale", () => {
  it("sin sync_state todavía no hace nada (lo inicia el script, no una lectura)", async () => {
    const { source, requests } = pagedSource([{}]);
    expect(await refreshIfStale(db, deploymentId, { rpcUrl: "https://rpc.test", source })).toBe("skipped");
    expect(requests).toHaveLength(0);
  });

  it("si lo indexado es reciente no consulta el RPC", async () => {
    await advanceSyncState(db, deploymentId, { cursor: cursorAt(100), lastLedger: 100, lastLedgerTime: 1000 });
    const { source, requests } = pagedSource([{}]);
    expect(await refreshIfStale(db, deploymentId, { rpcUrl: "https://rpc.test", source })).toBe("fresh");
    expect(requests).toHaveLength(0);
  });

  it("si está viejo reconcilia una sola vez aunque lleguen varias lecturas a la vez", async () => {
    await advanceSyncState(db, deploymentId, { cursor: cursorAt(100), lastLedger: 100, lastLedgerTime: 1000 });
    await old(60);
    const { source, requests } = pagedSource([{ cursor: cursorAt(200), latestLedger: 200, latestLedgerCloseTime: "2000" }]);
    const results = await Promise.all([1, 2, 3].map(() => refreshIfStale(db, deploymentId, { rpcUrl: "https://rpc.test", source })));
    expect(results.filter((r) => r === "refreshed")).toHaveLength(1);
    expect(results.filter((r) => r === "fresh")).toHaveLength(2);
    expect(requests).toHaveLength(1);
    expect(await getSyncState(db, deploymentId)).toMatchObject({ lastLedger: 200, lastLedgerTime: 2000 });
  });

  it("un fallo del RPC no lanza: devuelve `failed` y se sirve lo indexado", async () => {
    await advanceSyncState(db, deploymentId, { cursor: cursorAt(100), lastLedger: 100, lastLedgerTime: 1000 });
    await old(60);
    const source = {
      async getEvents(): Promise<never> {
        throw new Error("RPC caído");
      },
    };
    expect(await refreshIfStale(db, deploymentId, { rpcUrl: "https://rpc.test", source })).toBe("failed");
    expect(await getSyncState(db, deploymentId)).toMatchObject({ lastLedger: 100, lastLedgerTime: 1000 });
  });
});

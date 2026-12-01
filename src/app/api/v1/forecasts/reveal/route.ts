import { connection } from "next/server";

import { jsonResponse } from "@/server/api/http";
import { readJsonBody, writeRoute } from "@/server/api/route";
import { getSyncState } from "@/server/db/sync";
import { isRevealable } from "@/server/db/theses";
import { revealFromReceipt } from "@/server/forecasts/prepare";

export async function POST(request: Request) {
  await connection();
  return writeRoute(async ({ db, deploymentId, requestId }) => {
    const body = await readJsonBody(request);
    const state = await getSyncState(db, deploymentId);
    const result = await revealFromReceipt(db, deploymentId, body, async (closesAt) => isRevealable(closesAt, state?.lastLedgerTime ?? null));
    return jsonResponse(result, "no-store", requestId);
  });
}

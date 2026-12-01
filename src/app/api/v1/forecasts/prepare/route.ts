import { connection } from "next/server";

import { jsonResponse } from "@/server/api/http";
import { readJsonBody, writeRoute } from "@/server/api/route";
import { prepareForecast } from "@/server/forecasts/prepare";
import { preparePorts } from "@/server/forecasts/ports";

export async function POST(request: Request) {
  await connection();
  return writeRoute(async ({ db, deploymentId, requestId }) => {
    const body = await readJsonBody(request);
    return jsonResponse(await prepareForecast(preparePorts(db, deploymentId), body), "no-store", requestId);
  });
}

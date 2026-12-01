import { connection, type NextRequest } from "next/server";

import { CACHE_PUBLIC, jsonResponse } from "@/server/api/http";
import { getMakerApi } from "@/server/api/makers";
import { readRoute } from "@/server/api/route";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/v1/makers/[address]">) {
  await connection();
  const { address } = await ctx.params;
  return readRoute(async ({ db, deploymentId, requestId }) =>
    jsonResponse(await getMakerApi(db, deploymentId, address), CACHE_PUBLIC, requestId),
  );
}

import { connection, type NextRequest } from "next/server";

import { CACHE_PUBLIC, jsonResponse } from "@/server/api/http";
import { proofApi } from "@/server/api/questions";
import { readRoute } from "@/server/api/route";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/v1/proof/[id]">) {
  await connection();
  const { id } = await ctx.params;
  return readRoute(async ({ db, deploymentId, requestId }) =>
    jsonResponse(await proofApi(db, deploymentId, id), CACHE_PUBLIC, requestId),
  );
}

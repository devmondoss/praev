import { connection, type NextRequest } from "next/server";

import { CACHE_PUBLIC, jsonResponse } from "@/server/api/http";
import { listEvidenceApi } from "@/server/api/questions";
import { readRoute } from "@/server/api/route";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/v1/questions/[id]/evidence">) {
  await connection();
  const { id } = await ctx.params;
  return readRoute(async ({ db, deploymentId, requestId }) =>
    jsonResponse(await listEvidenceApi(db, deploymentId, id, request.nextUrl.searchParams), CACHE_PUBLIC, requestId),
  );
}

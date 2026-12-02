import { connection, type NextRequest } from "next/server";

import { CACHE_PUBLIC, jsonResponse } from "@/server/api/http";
import { getMakerApi } from "@/server/api/makers";
import { readRoute } from "@/server/api/route";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/v1/makers/[address]">) {
  await connection();
  const { address } = await ctx.params;
  return readRoute(async ({ db, deploymentId, requestId }) =>
    jsonResponse(await getMakerApi(db, deploymentId, address, request.nextUrl.searchParams), CACHE_PUBLIC, requestId),
  );
}

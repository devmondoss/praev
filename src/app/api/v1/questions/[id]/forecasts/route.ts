import { connection, type NextRequest } from "next/server";

import { jsonResponse } from "@/server/api/http";
import { listForecastsApi } from "@/server/api/questions";
import { readRoute } from "@/server/api/route";

// Sin caché: el momento del revelado no puede quedar retenido en un intermediario.
export async function GET(request: NextRequest, ctx: RouteContext<"/api/v1/questions/[id]/forecasts">) {
  await connection();
  const { id } = await ctx.params;
  return readRoute(async ({ db, deploymentId, requestId }) =>
    jsonResponse(await listForecastsApi(db, deploymentId, id, request.nextUrl.searchParams), "no-store", requestId),
  );
}

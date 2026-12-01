import { connection, type NextRequest } from "next/server";

import { CACHE_PUBLIC, jsonResponse } from "@/server/api/http";
import { listQuestionsApi } from "@/server/api/questions";
import { readRoute } from "@/server/api/route";

export async function GET(request: NextRequest) {
  await connection();
  return readRoute(async ({ db, deploymentId, requestId }) =>
    jsonResponse(await listQuestionsApi(db, deploymentId, request.nextUrl.searchParams), CACHE_PUBLIC, requestId),
  );
}

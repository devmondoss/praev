import { connection } from "next/server";

import { ApiError, jsonResponse } from "@/server/api/http";
import { writeRoute } from "@/server/api/route";
import { paymentPorts } from "@/server/payments/ports";
import { paymentState } from "@/server/payments/service";

export async function GET(_request: Request, ctx: RouteContext<"/api/v1/payments/[hash]">) {
  await connection();
  const { hash } = await ctx.params;
  return writeRoute(async ({ db, deploymentId, requestId }) => {
    if (!/^[0-9a-f]{64}$/.test(hash)) throw new ApiError("INVALID_INPUT", "El hash debe ser de 64 hex en minúsculas.");
    return jsonResponse(await paymentState(paymentPorts(db, deploymentId), hash), "no-store", requestId);
  });
}

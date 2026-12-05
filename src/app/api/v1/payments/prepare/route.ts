import { connection } from "next/server";

import { jsonResponse } from "@/server/api/http";
import { readJsonBody, writeRoute } from "@/server/api/route";
import { paymentPorts } from "@/server/payments/ports";
import { preparePayment } from "@/server/payments/service";

export async function POST(request: Request) {
  await connection();
  return writeRoute(async ({ db, deploymentId, requestId }) => {
    const body = await readJsonBody(request);
    return jsonResponse(await preparePayment(paymentPorts(db, deploymentId), body), "no-store", requestId);
  });
}

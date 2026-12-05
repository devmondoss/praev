import { connection } from "next/server";
import { z } from "zod";

import { ApiError } from "@/server/api/http";
import { readJsonBody, writeRoute } from "@/server/api/route";
import { paymentPorts } from "@/server/payments/ports";
import { submitPayment } from "@/server/payments/service";

const body = z.strictObject({ intentId: z.uuid(), signedXdr: z.string().min(1).max(12_000) });

export async function POST(request: Request) {
  await connection();
  return writeRoute(async ({ db, deploymentId, requestId }) => {
    const parsed = body.safeParse(await readJsonBody(request));
    if (!parsed.success) throw new ApiError("INVALID_INPUT", "Se espera { intentId, signedXdr }.");
    const result = await submitPayment(paymentPorts(db, deploymentId), parsed.data);
    return Response.json(result, {
      status: result.state === "submitted" ? 202 : 200,
      headers: { "cache-control": "no-store", "x-request-id": requestId },
    });
  });
}

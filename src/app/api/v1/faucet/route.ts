import { randomUUID } from "node:crypto";

import { connection } from "next/server";

import { errorResponse, jsonResponse } from "@/server/api/http";
import { readJsonBody } from "@/server/api/route";
import { faucetPorts } from "@/server/faucet/ports";
import { claimFaucet } from "@/server/faucet/service";

export async function POST(request: Request) {
  await connection();
  const requestId = randomUUID();
  try {
    const body = await readJsonBody(request);
    return jsonResponse(await claimFaucet(faucetPorts(), body), "no-store", requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

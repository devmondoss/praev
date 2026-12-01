import { connection } from "next/server";
import { z } from "zod";

import { ApiError } from "@/server/api/http";
import { readJsonBody, writeRoute } from "@/server/api/route";
import { submitProposal } from "@/server/proposals/submit";

const body = z.strictObject({ proposal: z.unknown(), signature: z.string().min(64).max(200) });

export async function POST(request: Request) {
  await connection();
  return writeRoute(async ({ db, requestId }) => {
    const parsed = body.safeParse(await readJsonBody(request));
    if (!parsed.success) throw new ApiError("INVALID_INPUT", "Se espera { proposal, signature }.");
    const result = await submitProposal(db, { proposal: parsed.data.proposal, signature: parsed.data.signature }, Math.floor(Date.now() / 1000));
    return Response.json({ id: result.id, status: result.status }, { status: result.created ? 201 : 200, headers: { "cache-control": "no-store", "x-request-id": requestId } });
  });
}

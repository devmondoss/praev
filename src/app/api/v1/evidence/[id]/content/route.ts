import { connection, type NextRequest } from "next/server";

import { getEvidenceContentApi } from "@/server/api/questions";
import { readRoute } from "@/server/api/route";

/** Bytes exactos como descarga: `nosniff` y `attachment`, nunca se interpretan como una página. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/v1/evidence/[id]/content">) {
  await connection();
  const { id } = await ctx.params;
  return readRoute(async ({ db, deploymentId, requestId }) => {
    const { bytes, contentHash } = await getEvidenceContentApi(db, deploymentId, id);
    return new Response(Buffer.from(bytes), {
      headers: {
        "content-type": "application/octet-stream",
        "content-disposition": `attachment; filename="evidencia-${id}.bin"`,
        "x-content-type-options": "nosniff",
        "x-content-sha256": contentHash,
        "cache-control": "public, max-age=3600, immutable",
        "x-request-id": requestId,
      },
    });
  });
}

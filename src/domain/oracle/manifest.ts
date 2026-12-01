/**
 * Manifest de resolución `praev.resolution.v1`. Su hash es la `evidence_hash`
 * que se ancla en la cadena: cualquiera recalcula la regla con las
 * observaciones y los hashes de los bytes de la fuente y llega al mismo valor.
 */
import { z } from "zod";

import { hashCanonical } from "@/lib/hash";
import { unixSeconds, uuidLower } from "@/lib/schemas/common";

export const RESOLUTION_SCHEMA = "praev.resolution.v1";

const hash = z.string().regex(/^[0-9a-f]{64}$/);

export const resolutionManifestSchema = z.strictObject({
  schema: z.literal(RESOLUTION_SCHEMA),
  questionId: uuidLower,
  specHash: hash,
  mode: z.enum(["LIVE", "DEMO"]),
  /** Solo en DEMO: «Simulación técnica, no observación oficial». */
  notice: z.string().nullable(),
  source: z.strictObject({ name: z.string(), url: z.string(), dataset: z.string(), stationOrSeries: z.string() }),
  evidence: z.array(
    z.strictObject({ url: z.string(), sha256: hash, bytes: z.int().nonnegative(), retrievedAt: unixSeconds, mime: z.string() }),
  ),
  observations: z.array(
    z.strictObject({ start: unixSeconds, end: unixSeconds, value: z.int().nonnegative().nullable() }),
  ),
  rule: z.strictObject({
    aggregation: z.enum(["sum", "single"]),
    operator: z.literal("gt"),
    thresholdScaled: z.int(),
    scale: z.int().min(1),
    missingPolicy: z.enum(["invalidate", "partial_yes_else_invalidate"]),
    observationStart: unixSeconds,
    observationEnd: unixSeconds,
  }),
  result: z.strictObject({
    outcome: z.enum(["YES", "NO", "INVALID"]),
    reason: z.string(),
    total: z.int().nullable(),
    coveredSeconds: z.int().nonnegative(),
    windowSeconds: z.int().nonnegative(),
  }),
  resolvedAtLedgerTime: unixSeconds,
});

export type ResolutionManifest = z.infer<typeof resolutionManifestSchema>;

export const DEMO_NOTICE = "Simulación técnica, no observación oficial";

/** Valida el manifest y devuelve sus bytes canónicos y el `evidence_hash` a anclar. */
export async function sealManifest(
  input: unknown,
): Promise<{ manifest: ResolutionManifest; bytes: Uint8Array; evidenceHash: string }> {
  const manifest = resolutionManifestSchema.parse(input);
  if (manifest.mode === "DEMO" && manifest.notice !== DEMO_NOTICE) {
    throw new Error("un manifest DEMO debe llevar el aviso «Simulación técnica, no observación oficial»");
  }
  if (manifest.mode === "LIVE" && manifest.notice !== null) throw new Error("un manifest LIVE no lleva aviso DEMO");
  const { bytes, hash: evidenceHash } = await hashCanonical(manifest);
  return { manifest, bytes, evidenceHash };
}

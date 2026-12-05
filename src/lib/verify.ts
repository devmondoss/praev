/**
 * Verificación independiente de una pregunta (HU-38, 06-stellar/06-onchain-proof).
 * Todo se recalcula en el navegador a partir de los bytes que entrega la API y se
 * compara con lo que dice el CONTRATO: no hay que confiar en praev. Sin red propia:
 * la lectura de la cadena entra por la interfaz `ChainReader`.
 */
import { canonicalBytes, chainIdFromUuid, isCanonicalJson, sha256Hex } from "@/lib/hash";
import { evaluateRule } from "@/domain/oracle/rule";
import { resolutionManifestSchema } from "@/domain/oracle/manifest";
import { parseQuestionSpec, type QuestionSpec } from "@/domain/questions/spec";
import { bcrpPeriodName, isBcrpSeriesUrl, parseBcrp } from "@/domain/oracle/adapters/bcrp";
import { parseFixture } from "@/domain/oracle/adapters/fixture";
import { parseSenamhi } from "@/domain/oracle/adapters/senamhi";
import { PRECIPITATION_STATIONS } from "@/domain/questions/templates/precipitation";

export type Check = {
  id: string;
  label: string;
  status: "ok" | "fail" | "na";
  detail?: string;
};

export interface ChainReader {
  getQuestion(chainId: string): Promise<{
    specHash: string;
    curator: string;
    resolver: string;
    mode: number;
    closesAt: number;
    observationStart: number;
    observationEnd: number;
    resolveAfter: number;
    resolveBy: number;
    terminal: number;
  } | null>;
  getForecast(chainId: string, forecaster: string, seq: number): Promise<{ commitment: string } | null>;
  getResolution(chainId: string): Promise<{ outcome: number; evidenceHash: string } | null>;
}

/** Lo que `GET /proof/{id}` entrega (y la verificación necesita). */
export type ProofInput = {
  questionId: string;
  specHash: string;
  chainId: string;
  specBytesB64: string;
  receipts: {
    forecasts: { address: string; seq: number; commitment: string }[];
    resolution: { outcome: "YES" | "NO" | "INVALID"; evidenceHash: string } | null;
  };
  manifestBytesB64: string | null;
};

/** Tesis reveladas (de `/forecasts`), para comprobar que cada una abre su compromiso. */
export type RevealedInput = { address: string; seq: number; commitment: string; thesis?: unknown };

const OUTCOME = { NO: 0, YES: 1, INVALID: 2 } as const;
const decodeB64 = (b64: string): Uint8Array => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const ok = (id: string, label: string, detail?: string): Check => ({ id, label, status: "ok", detail });
const fail = (id: string, label: string, detail: string): Check => ({ id, label, status: "fail", detail });
const na = (id: string, label: string, detail: string): Check => ({ id, label, status: "na", detail });

/** Bytes de la fuente descargados de `/evidence/{id}/content`, para recalcular desde cero. */
export type EvidenceFile = { bytes: Uint8Array };

/** Fecha local `YYYY-MM-DD` de un instante en una zona IANA (la de la pregunta). */
function localDateOf(unix: number, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(unix * 1000));
}

/** Observaciones que salen de los bytes de la fuente con el adaptador de su fuente, o `null` si no hay adaptador. */
function reparse(spec: QuestionSpec, bytes: Uint8Array) {
  if (spec.mode === "DEMO") return parseFixture(bytes, { questionId: spec.id, scale: spec.scale });
  if (spec.source.name === "BCRP" || isBcrpSeriesUrl(spec.source.url)) {
    return parseBcrp(bytes, {
      localDate: localDateOf(spec.observationStart, spec.timezone),
      periodName: bcrpPeriodName(spec.source.stationOrSeries),
      scale: spec.scale,
      observationStart: spec.observationStart,
      observationEnd: spec.observationEnd,
    });
  }
  const station = Object.values(PRECIPITATION_STATIONS).find((s) => spec.source.stationOrSeries.startsWith(s.wigos));
  if (spec.source.name === "SENAMHI" && station) return parseSenamhi(bytes, { stationId: station.wigos, variable: station.variable, scale: spec.scale });
  return null;
}

const byTime = <T extends { start: number; end: number }>(xs: readonly T[]) => [...xs].sort((a, b) => a.start - b.start || a.end - b.end);

export async function verifyProof(
  proof: ProofInput,
  chain: ChainReader,
  revealed: readonly RevealedInput[] = [],
  evidence: readonly EvidenceFile[] | null = null,
): Promise<Check[]> {
  const checks: Check[] = [];

  // 1. Los bytes de la spec producen el specHash publicado, son canónicos y válidos.
  const specBytes = decodeB64(proof.specBytesB64);
  const specHash = await sha256Hex(specBytes);
  checks.push(
    specHash === proof.specHash
      ? ok("spec-hash", "SHA-256 de la spec = specHash", specHash)
      : fail("spec-hash", "SHA-256 de la spec = specHash", `calculado ${specHash}, publicado ${proof.specHash}`),
  );
  checks.push(
    isCanonicalJson(specBytes)
      ? ok("spec-canonical", "La spec está en forma canónica (praev-c14n-v1)")
      : fail("spec-canonical", "La spec está en forma canónica (praev-c14n-v1)", "los bytes no son canónicos"),
  );
  let spec;
  try {
    spec = parseQuestionSpec(JSON.parse(new TextDecoder().decode(specBytes)));
    checks.push(ok("spec-schema", "La spec cumple el esquema praev.question.v2"));
  } catch (error) {
    checks.push(fail("spec-schema", "La spec cumple el esquema praev.question.v2", error instanceof Error ? error.message : "inválida"));
    return checks;
  }

  // 2. El identificador de cadena es SHA-256 del UUID.
  const chainId = await chainIdFromUuid(proof.questionId);
  checks.push(
    chainId === proof.chainId && spec.id === proof.questionId
      ? ok("chain-id", "chainId = SHA-256(UUID de la pregunta)", chainId)
      : fail("chain-id", "chainId = SHA-256(UUID de la pregunta)", `calculado ${chainId}`),
  );

  // 3. El contrato tiene la misma pregunta.
  const onChain = await chain.getQuestion(chainId);
  if (!onChain) {
    checks.push(fail("chain-question", "El contrato tiene la pregunta", "get_question devolvió NotFound"));
  } else {
    const same =
      onChain.specHash === specHash &&
      onChain.curator === spec.curator &&
      onChain.resolver === spec.resolver &&
      onChain.mode === (spec.mode === "LIVE" ? 0 : 1) &&
      onChain.closesAt === spec.closesAt &&
      onChain.observationStart === spec.observationStart &&
      onChain.observationEnd === spec.observationEnd &&
      onChain.resolveAfter === spec.resolveAfter &&
      onChain.resolveBy === spec.resolveBy;
    checks.push(
      same
        ? ok("chain-question", "El contrato guarda el mismo specHash, roles y tiempos", `specHash on-chain ${onChain.specHash}`)
        : fail("chain-question", "El contrato guarda el mismo specHash, roles y tiempos", "algún campo difiere de la spec publicada"),
    );
  }

  // 4. Cada compromiso publicado existe en el contrato con el mismo valor.
  if (proof.receipts.forecasts.length === 0) {
    checks.push(na("forecasts", "Compromisos de tesis", "todavía no hay tesis selladas"));
  } else {
    const bad: string[] = [];
    for (const f of proof.receipts.forecasts) {
      const c = await chain.getForecast(chainId, f.address, f.seq);
      if (!c || c.commitment !== f.commitment) bad.push(`${f.address.slice(0, 6)}… v${f.seq}`);
    }
    checks.push(
      bad.length === 0
        ? ok("forecasts", `${proof.receipts.forecasts.length} compromiso(s) coinciden con el contrato`)
        : fail("forecasts", "Compromisos de tesis coinciden con el contrato", `no coinciden: ${bad.join(", ")}`),
    );
  }

  // 5. Las tesis reveladas abren su compromiso (SHA-256 de la forma canónica).
  const withThesis = revealed.filter((r) => r.thesis !== undefined);
  if (withThesis.length === 0) {
    checks.push(na("reveal", "Tesis reveladas abren su compromiso", "no hay tesis reveladas (o la pregunta no cerró)"));
  } else {
    const bad: string[] = [];
    for (const r of withThesis) {
      const hash = await sha256Hex(canonicalBytes(r.thesis));
      if (hash !== r.commitment) bad.push(`${r.address.slice(0, 6)}… v${r.seq}`);
    }
    checks.push(
      bad.length === 0
        ? ok("reveal", `${withThesis.length} tesis revelada(s) abren su compromiso`)
        : fail("reveal", "Tesis reveladas abren su compromiso", `no abren: ${bad.join(", ")}`),
    );
  }

  // 6. Resolución: el manifest hashea al evidence_hash anclado y la regla recalculada da el mismo resultado.
  const resolution = proof.receipts.resolution;
  if (!resolution) {
    checks.push(na("resolution", "Resolución", "la pregunta aún no está resuelta"));
    return checks;
  }
  const onChainResolution = await chain.getResolution(chainId);
  if (!onChainResolution) {
    checks.push(fail("resolution-chain", "El contrato tiene la resolución", "get_resolution devolvió NotFound"));
    return checks;
  }
  checks.push(
    onChainResolution.evidenceHash === resolution.evidenceHash && onChainResolution.outcome === OUTCOME[resolution.outcome]
      ? ok("resolution-chain", "El contrato registra el mismo resultado y evidence_hash", `${resolution.outcome} · ${onChainResolution.evidenceHash}`)
      : fail("resolution-chain", "El contrato registra el mismo resultado y evidence_hash", "difiere de lo publicado"),
  );
  if (!proof.manifestBytesB64) {
    checks.push(fail("manifest", "El manifest está disponible", "falta el manifest de resolución"));
    return checks;
  }
  const manifestBytes = decodeB64(proof.manifestBytesB64);
  const manifestHash = await sha256Hex(manifestBytes);
  checks.push(
    manifestHash === onChainResolution.evidenceHash
      ? ok("manifest-hash", "SHA-256 del manifest = evidence_hash anclado en la cadena", manifestHash)
      : fail("manifest-hash", "SHA-256 del manifest = evidence_hash anclado en la cadena", `calculado ${manifestHash}`),
  );
  try {
    const manifest = resolutionManifestSchema.parse(JSON.parse(new TextDecoder().decode(manifestBytes)));
    const consistent =
      manifest.questionId === spec.id &&
      manifest.specHash === specHash &&
      manifest.rule.thresholdScaled === spec.thresholdScaled &&
      manifest.rule.scale === spec.scale &&
      manifest.rule.aggregation === spec.aggregation &&
      manifest.rule.missingPolicy === spec.missingPolicy;
    checks.push(
      consistent
        ? ok("manifest-spec", "El manifest usa la misma pregunta, umbral y regla de la spec")
        : fail("manifest-spec", "El manifest usa la misma pregunta, umbral y regla de la spec", "difiere de la spec"),
    );
    const recomputed = evaluateRule(manifest.rule, manifest.observations);
    checks.push(
      recomputed.outcome === manifest.result.outcome && recomputed.total === manifest.result.total
        ? ok("rule", "Recalculando la regla con las observaciones se obtiene el mismo resultado", `${recomputed.outcome} · total ${String(recomputed.total)}`)
        : fail("rule", "Recalculando la regla con las observaciones se obtiene el mismo resultado", `recalculado ${recomputed.outcome}/${String(recomputed.total)}, manifest ${manifest.result.outcome}/${String(manifest.result.total)}`),
    );
    checks.push(
      OUTCOME[manifest.result.outcome] === onChainResolution.outcome
        ? ok("outcome", "El resultado del manifest coincide con el de la cadena")
        : fail("outcome", "El resultado del manifest coincide con el de la cadena", "el contrato registró otro resultado"),
    );

    // 7. Los bytes de la fuente: su hash es el del manifest y, releídos, dan las mismas observaciones.
    if (evidence === null || evidence.length === 0) {
      checks.push(na("evidence", "Bytes de la fuente", "no se descargaron los bytes de la evidencia"));
    } else {
      const hashes = await Promise.all(evidence.map((e) => sha256Hex(e.bytes)));
      const wanted = manifest.evidence.map((e) => e.sha256);
      const missing = wanted.filter((h) => !hashes.includes(h));
      checks.push(
        missing.length === 0
          ? ok("evidence-hash", "El SHA-256 de los bytes de la fuente coincide con el del manifest")
          : fail("evidence-hash", "El SHA-256 de los bytes de la fuente coincide con el del manifest", `faltan o difieren: ${missing.map((h) => h.slice(0, 12)).join(", ")}`),
      );
      const match = evidence.find((_, i) => hashes[i] === wanted[0]);
      if (match && missing.length === 0) {
        try {
          const again = reparse(spec, match.bytes);
          if (again === null) checks.push(na("evidence-observations", "Releer la fuente", "no hay adaptador para esta fuente en el navegador"));
          else {
            const same = JSON.stringify(byTime(again)) === JSON.stringify(byTime(manifest.observations));
            checks.push(
              same
                ? ok("evidence-observations", "Releyendo los bytes de la fuente salen las mismas observaciones del manifest", `${again.length} observación(es)`)
                : fail("evidence-observations", "Releyendo los bytes de la fuente salen las mismas observaciones del manifest", "las observaciones del manifest no salen de esos bytes"),
            );
          }
        } catch (error) {
          checks.push(fail("evidence-observations", "Releyendo los bytes de la fuente salen las mismas observaciones del manifest", error instanceof Error ? error.message : "no se pudo leer"));
        }
      }
    }
  } catch (error) {
    checks.push(fail("manifest-schema", "El manifest cumple el esquema praev.resolution.v1", error instanceof Error ? error.message : "inválido"));
  }
  return checks;
}

/** `true` si ninguna comprobación falló (las `na` no cuentan). */
export const allVerified = (checks: readonly Check[]): boolean => checks.every((c) => c.status !== "fail");

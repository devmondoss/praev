import "server-only";

import { type ResolutionManifest, DEMO_NOTICE, sealManifest } from "@/domain/oracle/manifest";
import { evaluateRule, type RuleResult } from "@/domain/oracle/rule";
import { chainIdFromUuid, sha256Hex } from "@/lib/hash";
import { getQuestion, type StoredQuestion } from "@/server/db/questions";
import { insertResolutionEvidence, insertResolutionPayload } from "@/server/db/resolution";
import type { Db } from "@/server/db/sql";

import { type FetchContext, fetcherFor, liveAdapter, manualBinaryFetched } from "./fetchers";

export interface ResolutionChain {
  /** Cierre del último ledger (Unix, s): el reloj de la cadena. */
  ledgerTime(): Promise<number>;
  readResolution(chainId: string): Promise<{ outcome: number; evidenceHash: string } | null>;
  resolve(args: { chainId: string; outcome: 0 | 1; evidenceHash: string }): Promise<{ txHash: string; ledger: number }>;
  invalidate(args: { chainId: string; evidenceHash: string }): Promise<{ txHash: string; ledger: number }>;
}

export type ResolvePorts = { db: Db; chain: ResolutionChain; fetch: FetchContext };

export type Readiness =
  | "ready" // se puede firmar
  | "too_early" // t < resolveAfter
  | "pending_data" // la fuente aún no publica; se espera hasta resolveBy
  | "already_resolved"
  | "not_open";

export type Preview = {
  question: StoredQuestion;
  chainId: string;
  ledgerTime: number;
  readiness: Readiness;
  action: "resolve" | "invalidate" | null;
  result: RuleResult | null;
  manifest: ResolutionManifest | null;
  manifestBytes: Uint8Array | null;
  evidenceHash: string | null;
  evidence: { url: string; bytes: Uint8Array; mime: string; retrievedAt: number; label: string }[];
  note: string;
};

/**
 * Prepara una resolución sin firmar nada (HU-24, 04-domain/09-oracle): comprueba
 * el reloj del ledger, recupera la evidencia de la fuente declarada, aplica la
 * regla, construye el manifest y su hash. Un dato que falta mientras la
 * ventana sigue abierta NO se invalida: se espera.
 */
export async function prepareResolution(ports: ResolvePorts, questionId: string): Promise<Preview> {
  const question = await getQuestion(ports.db, questionId);
  if (!question) throw new Error(`la pregunta ${questionId} no existe`);
  const chainId = await chainIdFromUuid(questionId);
  const ledgerTime = await ports.chain.ledgerTime();
  const empty = { evidence: [], result: null, manifest: null, manifestBytes: null, evidenceHash: null, action: null };
  const base = { question, chainId, ledgerTime };

  if (question.status !== "OPEN") {
    return { ...base, ...empty, readiness: "not_open", note: `la pregunta está ${question.status}` };
  }
  if (await ports.chain.readResolution(chainId)) {
    return { ...base, ...empty, readiness: "already_resolved", note: "la cadena ya tiene una resolución; ejecuta chain:reconcile" };
  }
  const { spec } = question;
  if (ports.fetch.manual && liveAdapter(spec)) {
    throw new Error("esta pregunta tiene adaptador automático; no se sustituye la fuente con --observed");
  }
  if (ledgerTime < spec.resolveAfter) {
    return { ...base, ...empty, readiness: "too_early", note: `faltan ${spec.resolveAfter - ledgerTime} s para resolveAfter (reloj del ledger)` };
  }

  let fetched;
  try {
    fetched = await fetcherFor(spec)(spec, ports.fetch);
  } catch (error) {
    if (!ports.fetch.manual || !(error instanceof Error) || !error.message.startsWith("sin adaptador")) throw error;
    fetched = manualBinaryFetched(spec, ports.fetch.manual, ports.fetch.now());
  }
  const rule = evaluateRule(spec, fetched.observations);
  const expired = ledgerTime > spec.resolveBy;

  // Mientras la ventana siga abierta, un faltante no se convierte en INVALID: se espera la publicación.
  if (rule.outcome === "INVALID" && rule.invalidKind === "missing" && !expired) {
    return {
      ...base,
      ...empty,
      evidence: fetched.evidence,
      result: rule,
      readiness: "pending_data",
      note: `la fuente aún no publica el periodo; se espera hasta resolveBy (${new Date(spec.resolveBy * 1000).toISOString()})`,
    };
  }

  // Fuera de la ventana de `resolve` solo se puede invalidar (contrato): nunca se improvisa un YES/NO.
  const result: RuleResult = expired
    ? { ...rule, outcome: "INVALID", invalidKind: rule.invalidKind ?? "missing", reason: "venció la ventana de resolución (resolveBy): solo se puede invalidar" }
    : rule;

  const hashed = await Promise.all(
    fetched.evidence.map(async (e) => ({ url: e.url, sha256: await sha256Hex(e.bytes), bytes: e.bytes.byteLength, retrievedAt: e.retrievedAt, mime: e.mime })),
  );
  const { manifest, bytes, evidenceHash } = await sealManifest({
    schema: "praev.resolution.v1",
    questionId,
    specHash: question.specHash,
    mode: spec.mode,
    notice: spec.mode === "DEMO" ? DEMO_NOTICE : null,
    source: spec.source,
    evidence: hashed,
    observations: fetched.observations,
    rule: {
      aggregation: spec.aggregation,
      operator: spec.operator,
      thresholdScaled: spec.thresholdScaled,
      scale: spec.scale,
      missingPolicy: spec.missingPolicy,
      observationStart: spec.observationStart,
      observationEnd: spec.observationEnd,
    },
    result: {
      outcome: result.outcome,
      reason: result.reason,
      total: result.total,
      coveredSeconds: result.coveredSeconds,
      windowSeconds: result.windowSeconds,
    },
    resolvedAtLedgerTime: ledgerTime,
  });

  return {
    ...base,
    readiness: "ready",
    action: result.outcome === "INVALID" ? "invalidate" : "resolve",
    result,
    manifest,
    manifestBytes: bytes,
    evidenceHash,
    evidence: fetched.evidence,
    note: "lista para firmar",
  };
}

export type ExecutedResolution = { txHash: string; ledger: number; action: "resolve" | "invalidate"; evidenceHash: string };

/**
 * Ejecuta una resolución ya mostrada y confirmada por el operador: guarda la
 * evidencia y el manifest ANTES de enviar, firma con el resolvedor, espera
 * SUCCESS con su evento y relee el contrato para comparar resultado y hash.
 */
export async function executeResolution(ports: ResolvePorts, preview: Preview): Promise<ExecutedResolution> {
  if (preview.readiness !== "ready" || !preview.action || !preview.result || !preview.manifestBytes || !preview.evidenceHash) {
    throw new Error(`la resolución no está lista (${preview.readiness}): ${preview.note}`);
  }
  const { question, chainId, evidenceHash } = preview;
  for (const e of preview.evidence) {
    await insertResolutionEvidence(ports.db, {
      questionId: question.id,
      sourceUrl: e.url,
      sourceLabel: e.label,
      retrievedAt: e.retrievedAt,
      mime: e.mime,
      bytes: e.bytes,
    });
  }
  await insertResolutionPayload(ports.db, { questionId: question.id, evidenceHash, bytes: preview.manifestBytes });

  const sent =
    preview.action === "invalidate"
      ? await ports.chain.invalidate({ chainId, evidenceHash })
      : await ports.chain.resolve({ chainId, outcome: preview.result.outcome === "YES" ? 1 : 0, evidenceHash });

  const onChain = await ports.chain.readResolution(chainId);
  const expectedOutcome = preview.action === "invalidate" ? 2 : preview.result.outcome === "YES" ? 1 : 0;
  if (!onChain || onChain.evidenceHash !== evidenceHash || onChain.outcome !== expectedOutcome) {
    throw new Error(`tras ${sent.txHash} el contrato no tiene la resolución esperada`);
  }
  return { ...sent, action: preview.action, evidenceHash };
}

import "server-only";

import { CATEGORY_IDS } from "@/domain/questions/categories";
import { isStellarAccountId } from "@/lib/schemas/stellar";
import { consensusOf } from "@/lib/consensus";
import { DEPLOYMENT, explorerContractUrl, explorerTxUrl } from "@/lib/stellar/deployment";
import { getPublishedBrief } from "@/server/db/ai-runs";
import { getBaseline } from "@/server/db/baselines";
import { countSealedMakers } from "@/server/db/forecasts";
import { getQuestion, getSpecBytes, listQuestionsPage, type StoredQuestion } from "@/server/db/questions";
import { getResolutionPayload } from "@/server/db/resolution";
import { type Db, toSafeInt } from "@/server/db/sql";
import { getSyncState } from "@/server/db/sync";
import { isRevealable, listRevealedTheses } from "@/server/db/theses";

import { ApiError, decodeCursor, encodeCursor, parseEnum, parseLimit, parseUuid } from "./http";

const OUTCOME = { 0: "NO", 1: "YES", 2: "INVALID" } as const;

async function indexedClock(db: Db, deploymentId: string): Promise<{ indexed: boolean; lastLedgerTime: number | null }> {
  const state = await getSyncState(db, deploymentId);
  return { indexed: state?.lastLedger != null, lastLedgerTime: state?.lastLedgerTime ?? null };
}

function proofOf(q: StoredQuestion) {
  return {
    chainId: q.chainId,
    contractId: DEPLOYMENT.contractId,
    specHash: q.specHash,
    createdTx: q.createdTx,
    explorer: { contract: explorerContractUrl(), createdTx: q.createdTx ? explorerTxUrl(q.createdTx) : null },
  };
}

type Cursor = { closesAt: number; id: string };
const isCursor = (v: unknown): v is Cursor =>
  typeof v === "object" && v !== null && Number.isSafeInteger((v as Cursor).closesAt) && typeof (v as Cursor).id === "string";

/** GET /questions — filtros con allowlist, `limit` 1–50 y cursor opaco. */
export async function listQuestionsApi(db: Db, deploymentId: string, params: URLSearchParams) {
  const mode = parseEnum(params.get("mode"), ["LIVE", "DEMO"] as const, "mode");
  const status = parseEnum(params.get("status"), ["OPEN", "RESOLVED", "INVALID", "CANCELLED"] as const, "status");
  const category = parseEnum(params.get("category"), CATEGORY_IDS as readonly string[], "category");
  const limit = parseLimit(params.get("limit"));
  const cursor = params.get("cursor");
  const after = cursor ? decodeCursor(cursor, isCursor) : null;

  const rows = await listQuestionsPage(db, deploymentId, { mode, status, category, after }, limit + 1);
  const page = rows.slice(0, limit);
  const { indexed } = await indexedClock(db, deploymentId);
  const counts = indexed ? await countSealedMakers(db, page.map((q) => q.id)) : null;
  const last = page.at(-1);
  return {
    items: page.map((q) => ({
      id: q.id,
      status: q.status,
      spec: q.spec,
      proof: proofOf(q),
      // Sin indexador el conteo sería un 0 no verificado.
      sealedCount: counts ? (counts.get(q.id) ?? 0) : null,
    })),
    nextCursor: rows.length > limit && last ? encodeCursor({ closesAt: last.spec.closesAt, id: last.id } satisfies Cursor) : null,
  };
}

async function resolutionOf(db: Db, questionId: string) {
  const [row] = await db.query<{ outcome: unknown; evidence_hash: string; tx_hash: string; ledger_time: unknown }>(
    `select outcome, evidence_hash, tx_hash, ledger_time from resolutions where question_id = $1::uuid`,
    [questionId],
  );
  if (!row) return null;
  const outcome = toSafeInt(row.outcome, "outcome") as 0 | 1 | 2;
  return {
    outcome: OUTCOME[outcome],
    evidenceHash: row.evidence_hash,
    txHash: row.tx_hash,
    explorer: explorerTxUrl(row.tx_hash),
    ledgerTime: toSafeInt(row.ledger_time, "ledger_time"),
  };
}

async function requireQuestion(db: Db, deploymentId: string, rawId: string): Promise<StoredQuestion> {
  const q = await getQuestion(db, parseUuid(rawId));
  // Un borrador no es público: se ve igual que una pregunta que no existe.
  if (!q || q.deploymentId !== deploymentId || q.status === "DRAFT" || q.status === "REVIEW") {
    throw new ApiError("QUESTION_NOT_FOUND", "La pregunta no existe.");
  }
  return q;
}

/** GET /questions/{id} — `consensus` es `null` antes del cierre. */
export async function getQuestionApi(db: Db, deploymentId: string, rawId: string) {
  const q = await requireQuestion(db, deploymentId, rawId);
  const { indexed, lastLedgerTime } = await indexedClock(db, deploymentId);
  const counts = indexed ? await countSealedMakers(db, [q.id]) : null;
  const revealable = isRevealable(q.spec.closesAt, lastLedgerTime);

  let consensus: ReturnType<typeof consensusOf> = { all: null, human: null };
  if (revealable) {
    const revealed = await listRevealedTheses(db, q.id);
    consensus = consensusOf(
      revealed.map((r) => ({ address: r.address, seq: r.seq, kind: r.thesis.kind, probabilityBps: r.thesis.probabilityBps })),
    );
  }
  const anchor = await getBaseline(db, q.id);
  const briefRun = await getPublishedBrief(db, q.id);
  return {
    spec: q.spec,
    status: q.status,
    proof: proofOf(q),
    sealedCount: counts ? (counts.get(q.id) ?? 0) : null,
    revealed: revealable,
    consensus: consensus.all,
    humanConsensus: consensus.human,
    anchor: anchor && {
      probabilityBps: anchor.probabilityBps,
      method: anchor.method,
      sampleSize: anchor.sampleSize,
      fixedAt: anchor.fixedAt,
    },
    // Solo el brief que el operador revisó y publicó; nunca trae una probabilidad (se valida al generarlo).
    brief: briefRun && {
      ...(briefRun.output as { items: { evidenceId: string; summary: string; bearing: "toward_yes" | "toward_no" | "neutral" }[]; dataNotes: string[]; limitations: string[] }),
      model: briefRun.model,
      provider: briefRun.provider,
      promptVersion: briefRun.promptVersion,
      cutoff: briefRun.cutoff,
    },
    resolution: await resolutionOf(db, q.id),
  };
}

type ForecastCursor = { address: string; seq: number };
const isForecastCursor = (v: unknown): v is ForecastCursor =>
  typeof v === "object" && v !== null && typeof (v as ForecastCursor).address === "string" && Number.isSafeInteger((v as ForecastCursor).seq);

/**
 * GET /questions/{id}/forecasts — antes del cierre solo compromisos (address, seq,
 * commitment, hora y tx); después, la tesis con su estado `revealed/unrevealed`.
 */
export async function listForecastsApi(db: Db, deploymentId: string, rawId: string, params: URLSearchParams) {
  const q = await requireQuestion(db, deploymentId, rawId);
  const limit = parseLimit(params.get("limit"), 50);
  const cursor = params.get("cursor");
  const after = cursor ? decodeCursor(cursor, isForecastCursor) : null;
  const address = params.get("address");
  if (address !== null && !isStellarAccountId(address)) throw new ApiError("INVALID_INPUT", "address debe ser una dirección G… válida");
  const { lastLedgerTime } = await indexedClock(db, deploymentId);
  const revealable = isRevealable(q.spec.closesAt, lastLedgerTime);

  const rows = await db.query<{ address: string; seq: unknown; commitment: string; ledger_time: unknown; tx_hash: string }>(
    `select address, seq, commitment, ledger_time, tx_hash from forecasts
     where question_id = $1::uuid
       and ($2::text is null or (address, seq) > ($2::text, $3::integer))
       and ($5::text is null or address = $5::text)
     order by address asc, seq asc limit $4::integer`,
    [q.id, after?.address ?? null, after?.seq ?? 0, limit + 1, address],
  );
  const page = rows.slice(0, limit);
  const revealed = revealable ? await listRevealedTheses(db, q.id) : [];
  const byKey = new Map(revealed.map((r) => [`${r.address}:${r.seq}:${r.commitment}`, r.thesis]));

  const items = page.map((row) => {
    const seq = toSafeInt(row.seq, "seq");
    const base = {
      address: row.address,
      seq,
      commitment: row.commitment,
      ledgerTime: toSafeInt(row.ledger_time, "ledger_time"),
      txHash: row.tx_hash,
      explorer: explorerTxUrl(row.tx_hash),
    };
    if (!revealable) return base;
    const thesis = byKey.get(`${row.address}:${seq}:${row.commitment}`);
    return thesis ? { ...base, status: "revealed" as const, thesis } : { ...base, status: "unrevealed" as const };
  });
  const last = page.at(-1);
  return {
    items,
    revealed: revealable,
    nextCursor:
      rows.length > limit && last ? encodeCursor({ address: last.address, seq: toSafeInt(last.seq, "seq") } satisfies ForecastCursor) : null,
  };
}

/** GET /proof/{id} — todo lo necesario para verificar una pregunta sin confiar en praev. */
export async function proofApi(db: Db, deploymentId: string, rawId: string) {
  const q = await getQuestion(db, parseUuid(rawId));
  if (!q || q.deploymentId !== deploymentId || q.status === "DRAFT" || q.status === "REVIEW") {
    throw new ApiError("PROOF_NOT_FOUND", "No hay prueba para esa pregunta.");
  }
  const specBytes = await getSpecBytes(db, q.id);
  if (!specBytes) throw new ApiError("INTEGRITY_ERROR", "Falta la spec guardada.");
  const forecasts = await db.query<{ address: string; seq: unknown; commitment: string; tx_hash: string; ledger: unknown }>(
    `select address, seq, commitment, tx_hash, ledger from forecasts where question_id = $1::uuid order by address, seq`,
    [q.id],
  );
  const resolution = await resolutionOf(db, q.id);
  let manifest: unknown = null;
  let manifestBytesB64: string | null = null;
  if (resolution) {
    const bytes = await getResolutionPayload(db, q.id, resolution.evidenceHash);
    if (bytes) {
      manifestBytesB64 = Buffer.from(bytes).toString("base64");
      manifest = JSON.parse(Buffer.from(bytes).toString("utf8"));
    }
  }
  return {
    questionId: q.id,
    status: q.status,
    ...proofOf(q),
    specBytesB64: Buffer.from(specBytes).toString("base64"),
    receipts: {
      created: q.createdTx,
      forecasts: forecasts.map((f) => ({
        address: f.address,
        seq: toSafeInt(f.seq, "seq"),
        commitment: f.commitment,
        txHash: f.tx_hash,
        ledger: toSafeInt(f.ledger, "ledger"),
      })),
      resolution,
    },
    manifest,
    manifestBytesB64,
  };
}

/** GET /questions/{id}/evidence — metadatos de las evidencias (los bytes van en /evidence/{id}/content). */
export async function listEvidenceApi(db: Db, deploymentId: string, rawId: string, params: URLSearchParams) {
  const q = await requireQuestion(db, deploymentId, rawId);
  const purpose = parseEnum(params.get("purpose"), ["forecast", "resolution"] as const, "purpose");
  const rows = await db.query<{ id: string; purpose: string; source_url: string; source_label: string; retrieved_at: unknown; mime: string; content_hash: string; size: unknown }>(
    `select id, purpose, source_url, source_label, retrieved_at, mime, content_hash, octet_length(content_bytes) as size
     from evidence where question_id = $1::uuid and ($2::text is null or purpose = $2) order by retrieved_at asc, id asc`,
    [q.id, purpose],
  );
  return {
    items: rows.map((r) => ({
      id: r.id,
      purpose: r.purpose,
      sourceUrl: r.source_url,
      sourceLabel: r.source_label,
      retrievedAt: Number(r.retrieved_at),
      mime: r.mime,
      contentHash: r.content_hash,
      size: r.size === null ? null : Number(r.size),
      contentUrl: `/api/v1/evidence/${r.id}/content`,
    })),
  };
}

/** GET /evidence/{id}/content — los bytes exactos, con su SHA-256, solo de preguntas públicas. */
export async function getEvidenceContentApi(db: Db, deploymentId: string, rawId: string) {
  const id = parseUuid(rawId);
  const [row] = await db.query<{ content_bytes: Uint8Array | null; content_hash: string; question_id: string }>(
    `select e.content_bytes, e.content_hash, e.question_id from evidence e
     join questions q on q.id = e.question_id
     where e.id = $1::uuid and q.deployment_id = $2::uuid and q.status not in ('DRAFT', 'REVIEW')`,
    [id, deploymentId],
  );
  if (!row || !row.content_bytes) throw new ApiError("PROOF_NOT_FOUND", "No hay evidencia publicable con ese id.");
  return { bytes: new Uint8Array(row.content_bytes), contentHash: row.content_hash };
}

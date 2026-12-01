import "server-only";

import { TransactionBuilder } from "@stellar/stellar-sdk";

import { parseThesis, sealThesis, ThesisValidationError } from "@/domain/forecasts/thesis";
import { canonicalString, chainIdFromUuid, sha256Hex } from "@/lib/hash";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ApiError } from "@/server/api/http";
import { createIntent, getIntent, type Intent, setIntentState } from "@/server/db/intents";
import { getQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import { insertThesisPayload, ThesisBytesError } from "@/server/db/theses";

export type TxStatus = { state: "success" | "failed" | "pending" | "not_found"; ledger?: number };

export interface PrepareChain {
  latestSeq(chainId: string, forecaster: string): Promise<number>;
  /** Simula y ensambla `submit_forecast`; lanza ApiError con el error del contrato si la simulación lo rechaza. */
  buildSubmitForecast(args: {
    chainId: string;
    forecaster: string;
    seq: number;
    commitment: string;
  }): Promise<{ unsignedXdr: string; txHash: string; maxTime: number }>;
  /** Envía el XDR firmado y espera un tiempo acotado; `pending` si aún no hay resultado. */
  send(signedXdr: string): Promise<TxStatus & { txHash: string }>;
  status(txHash: string): Promise<TxStatus>;
}

export type PreparePorts = {
  db: Db;
  deploymentId: string;
  chain: PrepareChain;
  now: () => number;
  /** Reconcilia la base tras confirmar (proyecta el evento); no debe lanzar. */
  afterConfirm?: () => Promise<void>;
};

/** Preparaciones por dirección en 10 minutos: una persona no necesita más y evita llenar la tabla de intents. */
export const MAX_PREPARES_PER_10_MIN = 20;

/** Margen mínimo antes del cierre para que una firma humana llegue a tiempo. */
export const MIN_SECONDS_TO_SIGN = 30;

export type PreparedForecast = {
  intentId: string;
  commitment: string;
  expected: { chainId: string; forecaster: string; seq: number; commitment: string };
  unsignedXdr: string;
  expiresAt: number;
  contractId: string;
  networkPassphrase: string;
};

/**
 * Prepara la firma de una tesis (POST /forecasts/prepare): valida, guarda los
 * bytes para poder revelarlos al cierre, simula la tx y la entrega SIN firmar
 * junto con un intent que fija lo que `submit` aceptará. No firma ni cobra.
 */
export async function prepareForecast(ports: PreparePorts, input: unknown): Promise<PreparedForecast> {
  let thesis;
  try {
    thesis = parseThesis(input);
  } catch (error) {
    if (error instanceof ThesisValidationError) {
      throw new ApiError("INVALID_INPUT", `Tesis inválida: ${error.issues.map((i) => `${i.path.join(".") || "(raíz)"}: ${i.message}`).join("; ")}`);
    }
    throw error;
  }
  if (thesis.kind !== "human") throw new ApiError("INVALID_INPUT", "Solo se firman tesis de tipo human por esta vía.");

  const question = await getQuestion(ports.db, thesis.questionId);
  if (!question || question.deploymentId !== ports.deploymentId || question.status === "DRAFT" || question.status === "REVIEW") {
    throw new ApiError("QUESTION_NOT_FOUND", "La pregunta no existe.");
  }
  if (question.status !== "OPEN") throw new ApiError("TERMINAL", "La pregunta ya no admite tesis.");
  const now = ports.now();
  if (question.spec.closesAt - now < MIN_SECONDS_TO_SIGN) throw new ApiError("QUESTION_CLOSED", "El plazo de pronóstico terminó o está por terminar.");
  if (thesis.informationCutoff > now) throw new ApiError("INVALID_INPUT", "informationCutoff no puede estar en el futuro.");
  if (thesis.forecaster === question.spec.curator || thesis.forecaster === question.spec.resolver) {
    throw new ApiError("ROLE_CONFLICT", "El curador y el resolvedor no pueden pronosticar.");
  }

  const [recent] = await ports.db.query<{ n: unknown }>(
    `select count(*) as n from tx_intents
     where deployment_id = $1::uuid and action = 'forecast' and expected ->> 'forecaster' = $2
       and created_at > now() - interval '10 minutes'`,
    [ports.deploymentId, thesis.forecaster],
  );
  if (Number(recent?.n ?? 0) >= MAX_PREPARES_PER_10_MIN) {
    throw new ApiError("RATE_LIMITED", "Demasiados intentos seguidos desde esta cuenta. Espera unos minutos.");
  }

  const chainId = await chainIdFromUuid(thesis.questionId);
  const latest = await ports.chain.latestSeq(chainId, thesis.forecaster);
  if (thesis.seq !== latest + 1) {
    throw new ApiError("SEQ_CONFLICT", `La versión debe ser ${latest + 1} (la cadena tiene ${latest}); no se cambia sola.`);
  }

  const { bytes, commitment } = await sealThesis(thesis);
  try {
    await insertThesisPayload(ports.db, {
      questionId: thesis.questionId,
      address: thesis.forecaster,
      seq: thesis.seq,
      commitment,
      bytes,
      source: "prepare",
    });
  } catch (error) {
    if (error instanceof ThesisBytesError) throw new ApiError("INVALID_INPUT", error.message);
    throw error;
  }

  const expected = { chainId, forecaster: thesis.forecaster, seq: thesis.seq, commitment };
  const built = await ports.chain.buildSubmitForecast(expected);
  const expiresAt = Math.min(built.maxTime, question.spec.closesAt);
  const intent = await createIntent(ports.db, {
    deploymentId: ports.deploymentId,
    action: "forecast",
    requestHash: await sha256Hex(new TextEncoder().encode(canonicalString(thesis))),
    expected,
    txHash: built.txHash,
    expiresAt,
  });
  return {
    intentId: intent.id,
    commitment,
    expected,
    unsignedXdr: built.unsignedXdr,
    expiresAt,
    contractId: DEPLOYMENT.contractId,
    networkPassphrase: DEPLOYMENT.networkPassphrase,
  };
}

export type SubmitResult = { state: "confirmed" | "failed" | "submitted"; txHash: string; ledger: number | null };

/**
 * Envía la tx firmada (POST /transactions/submit). Solo se envía lo que el
 * servidor preparó: el hash de la tx sin firmas debe ser el del intent. Repetir
 * el mismo envelope es idempotente y nunca crea otra versión. Un `submitted`
 * (202) no es SUCCESS: hay que consultar el estado.
 */
export async function submitSigned(ports: PreparePorts, input: { intentId: string; signedXdr: string }): Promise<SubmitResult> {
  const intent = await getIntent(ports.db, input.intentId);
  if (!intent || intent.action !== "forecast" || intent.deploymentId !== ports.deploymentId || !intent.txHash) {
    throw new ApiError("INTENT_NOT_FOUND", "No existe esa preparación de firma.");
  }
  if (intent.state === "confirmed") return { state: "confirmed", txHash: intent.txHash, ledger: null };
  if (intent.state === "prepared" && ports.now() > intent.expiresAt) {
    throw new ApiError("INTENT_EXPIRED", "La preparación venció: prepárala de nuevo.");
  }

  let tx;
  try {
    tx = TransactionBuilder.fromXDR(input.signedXdr, DEPLOYMENT.networkPassphrase);
  } catch {
    throw new ApiError("INVALID_XDR", "El XDR no es una transacción válida de testnet.");
  }
  if (!("operations" in tx) || "innerTransaction" in tx) throw new ApiError("INVALID_XDR", "No se admiten transacciones fee-bump.");
  if (tx.signatures.length === 0) throw new ApiError("INVALID_XDR", "La transacción no está firmada.");
  if (Buffer.from(tx.hash()).toString("hex") !== intent.txHash) {
    throw new ApiError("INTENT_MISMATCH", "La transacción firmada no es la que se preparó.");
  }

  await setIntentState(ports.db, intent.id, "submitted");
  const sent = await ports.chain.send(input.signedXdr);
  return settle(ports, intent, sent);
}

async function settle(ports: PreparePorts, intent: Intent, status: TxStatus): Promise<SubmitResult> {
  const txHash = intent.txHash as string;
  if (status.state === "success") {
    await setIntentState(ports.db, intent.id, "confirmed");
    await ports.afterConfirm?.();
    return { state: "confirmed", txHash, ledger: status.ledger ?? null };
  }
  if (status.state === "failed") {
    await setIntentState(ports.db, intent.id, "failed");
    return { state: "failed", txHash, ledger: status.ledger ?? null };
  }
  return { state: "submitted", txHash, ledger: null };
}

/**
 * GET /transactions/{hash}: consulta la red y reconcilia. `not_found` no significa
 * que no se haya ejecutado (puede no haberse propagado todavía): sigue pendiente.
 */
export async function transactionState(
  ports: PreparePorts,
  txHash: string,
): Promise<{ state: "confirmed" | "failed" | "pending"; txHash: string; ledger: number | null }> {
  const [row] = await ports.db.query<{ id: string }>(
    `select id from tx_intents where deployment_id = $1::uuid and tx_hash = $2`,
    [ports.deploymentId, txHash],
  );
  if (!row) throw new ApiError("INTENT_NOT_FOUND", "No hay ninguna transacción preparada con ese hash.");
  const intent = (await getIntent(ports.db, row.id)) as Intent;
  if (intent.state === "confirmed") return { state: "confirmed", txHash, ledger: null };
  const status = await ports.chain.status(txHash);
  if (status.state === "success" || status.state === "failed") {
    const settled = await settle(ports, intent, status);
    return { state: settled.state === "confirmed" ? "confirmed" : "failed", txHash, ledger: settled.ledger };
  }
  return { state: "pending", txHash, ledger: null };
}

/**
 * POST /forecasts/reveal: el maker devuelve su recibo. 200 solo si los bytes
 * abren un compromiso sellado en la cadena y la pregunta ya cerró; si no, 409.
 */
export async function revealFromReceipt(
  db: Db,
  deploymentId: string,
  input: unknown,
  revealable: (closesAt: number) => Promise<boolean>,
): Promise<{ questionId: string; address: string; seq: number; commitment: string }> {
  let sealed;
  try {
    sealed = await sealThesis(input);
  } catch (error) {
    if (error instanceof ThesisValidationError) throw new ApiError("INVALID_INPUT", "Recibo inválido.");
    throw error;
  }
  const { thesis, bytes, commitment } = sealed;
  const question = await getQuestion(db, thesis.questionId);
  if (!question || question.deploymentId !== deploymentId) throw new ApiError("QUESTION_NOT_FOUND", "La pregunta no existe.");
  if (!(await revealable(question.spec.closesAt))) throw new ApiError("QUESTION_NOT_CLOSED", "La pregunta aún no cerró.");
  const [onChain] = await db.query<{ commitment: string }>(
    `select commitment from forecasts where question_id = $1::uuid and address = $2 and seq = $3::integer`,
    [thesis.questionId, thesis.forecaster, thesis.seq],
  );
  if (!onChain || onChain.commitment !== commitment) {
    throw new ApiError("COMMITMENT_MISMATCH", "El recibo no abre el compromiso sellado en la cadena.");
  }
  await insertThesisPayload(db, { questionId: thesis.questionId, address: thesis.forecaster, seq: thesis.seq, commitment, bytes, source: "receipt" });
  return { questionId: thesis.questionId, address: thesis.forecaster, seq: thesis.seq, commitment };
}

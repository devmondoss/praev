import "server-only";

import {
  amountToStroops,
  canonicalAmount,
  issuerOf,
  MAX_PAYMENT_PREPARES_PER_10_MIN,
  MIN_NATIVE_LEFT_STROOPS,
  parsePaymentRequest,
  PAYMENT_DISCLAIMER,
  PAYMENT_FEE_STROOPS,
  PaymentInputError,
  paymentMemoHash,
  paymentMemoPreimage,
  paymentRequestHash,
  priceStroops,
  SIGN_WINDOW_SECONDS,
  withDestination,
  type PaymentRequest,
} from "@/domain/payments/payment";
import { TESTNET_PASSPHRASE } from "@/lib/env";
import { explorerTxUrl } from "@/lib/stellar/deployment";
import { ApiError } from "@/server/api/http";
import {
  confirmPayment,
  countRecentPaymentPrepares,
  findConfirmedSponsor,
  findReusablePrepared,
  getPaymentByIntent,
  getPaymentByTx,
  insertPayment,
  makerHasForecast,
  markPaymentFailed,
  markPaymentSubmitted,
  proposalIsOpen,
  questionIsPublic,
  type PaymentRow,
} from "@/server/db/payments";
import { createIntent, getIntent, setIntentState } from "@/server/db/intents";
import type { Db } from "@/server/db/sql";
import type { AccountView, ChainResult, PaymentChain } from "@/server/stellar/horizon-payments";
import { buildUnsignedPayment, parsePaymentEnvelope, PaymentTxError, type ObservedPayment } from "@/server/stellar/payment-tx";

export type PaymentPorts = {
  db: Db;
  deploymentId: string;
  now: () => number;
  /** Dirección pública que recibe el patrocinio. Sin ella no se prepara un sponsor. */
  treasury: string | null;
  chain: PaymentChain;
};

export type PreparedPayment = {
  intentId: string;
  reused: boolean;
  txHash: string;
  unsignedXdr: string;
  expiresAt: number;
  networkPassphrase: string;
  disclaimer: string;
  payment: PaymentView;
};

export type PaymentReceipt = {
  state: "confirmed" | "failed" | "submitted" | "prepared";
  txHash: string;
  ledger: number | null;
  explorer: string;
  disclaimer: string;
  reason: string | null;
  reasonCode: string | null;
  payment: PaymentView & { status: PaymentRow["status"] };
};

type PaymentView = {
  purpose: PaymentRow["purpose"];
  asset: PaymentRow["asset"];
  assetIssuer: string | null;
  amount: string;
  payer: string;
  destination: string;
  referenceType: PaymentRow["referenceType"];
  referenceId: string;
  questionId: string | null;
  memoHash: string;
  memoPreimage: string;
};

const FAILURE_TEXT: Record<string, string> = {
  op_no_trust: "La red rechazó el pago: falta la línea de confianza de USDC.",
  op_underfunded: "La red rechazó el pago: saldo insuficiente.",
  op_no_destination: "La red rechazó el pago: la cuenta de destino no existe.",
  op_no_issuer: "La red rechazó el pago: el emisor del activo no existe.",
  tx_too_late: "La transacción venció antes de entrar en un ledger.",
  tx_bad_auth: "La firma no corresponde a la cuenta que paga.",
  tx_bad_auth_extra: "La transacción trae una firma de más.",
  tx_bad_seq: "La cuenta cambió de secuencia: prepara el pago de nuevo.",
  tx_insufficient_fee: "La comisión no alcanza para la red.",
  tx_failed: "La red rechazó la transacción.",
  rejected: "La red rechazó la transacción.",
};

/**
 * Prepara un pago para que lo firme la wallet del usuario. El servidor no
 * tiene su clave. El XDR que vuelve, sin firmas, queda atado al hash que
 * `submit` aceptará. El monto sale de la tabla de precios, no del cliente.
 */
export async function preparePayment(ports: PaymentPorts, input: unknown): Promise<PreparedPayment> {
  const request = parseRequest(input);
  const destination = await resolveDestination(ports, request);
  const facts = withDestination(request, destination);
  if (facts.payer === facts.destination) {
    throw new ApiError("INVALID_INPUT", "La cuenta que paga y la que recibe no pueden ser la misma.");
  }
  await assertReference(ports, facts);
  if (facts.purpose === "sponsor" && (await findConfirmedSponsor(ports.db, ports.deploymentId, facts.payer, facts.referenceType, facts.referenceId))) {
    throw new ApiError("ALREADY_PAID", "Esta cuenta ya pagó el patrocinio de esa referencia. No se cobra dos veces.");
  }

  const memoPreimage = paymentMemoPreimage(facts);
  const memoHash = await paymentMemoHash(memoPreimage);
  const requestHash = await paymentRequestHash(facts);
  const now = ports.now();
  const reusable = await findReusablePrepared(ports.db, ports.deploymentId, requestHash, now);
  if (reusable) return toPrepared(reusable, true);

  const source = await requireAccount(ports, facts.payer, "Tu cuenta no existe en testnet. Pide XLM de prueba con Friendbot antes de pagar.");
  const destAccount = await requireAccount(
    ports,
    facts.destination,
    facts.purpose === "sponsor"
      ? "La cuenta que recibe el patrocinio no existe en testnet."
      : "La cuenta del maker no existe en testnet.",
  );
  assertFunds(facts, source, destAccount);

  if ((await countRecentPaymentPrepares(ports.db, ports.deploymentId, facts.payer)) >= MAX_PAYMENT_PREPARES_PER_10_MIN) {
    throw new ApiError("RATE_LIMITED", "Demasiados pagos preparados desde esta cuenta. Espera unos minutos.");
  }

  const maxTime = now + SIGN_WINDOW_SECONDS;
  const built = buildUnsignedPayment({
    source: facts.payer,
    sequence: source.sequence,
    destination: facts.destination,
    asset: facts.asset,
    amount: facts.amount,
    memoHash,
    maxTime,
  });
  const expected = {
    schema: "praev.pay.v1",
    purpose: facts.purpose,
    asset: facts.asset,
    amount: facts.amount,
    payer: facts.payer,
    destination: facts.destination,
    referenceType: facts.referenceType,
    referenceId: facts.referenceId,
    questionId: facts.questionId,
    memoHash,
  };

  const row = await ports.db.transaction(async (tx) => {
    const intent = await createIntent(tx, {
      deploymentId: ports.deploymentId,
      action: "payment",
      requestHash,
      expected,
      txHash: built.txHash,
      expiresAt: maxTime,
    });
    return insertPayment(tx, {
      deploymentId: ports.deploymentId,
      intentId: intent.id,
      purpose: facts.purpose,
      asset: facts.asset,
      assetIssuer: issuerOf(facts.asset),
      amount: facts.amount,
      amountStroops: priceStroops(facts.purpose, facts.asset),
      payer: facts.payer,
      destination: facts.destination,
      referenceType: facts.referenceType,
      referenceId: facts.referenceId,
      questionId: facts.questionId,
      memoPreimage,
      memoHash,
      requestHash,
      unsignedXdr: built.unsignedXdr,
      txHash: built.txHash,
      expiresAt: maxTime,
    });
  });
  return toPrepared(row, false);
}

/**
 * Envía la tx firmada solo si, sin las firmas, su hash es el que se preparó.
 * Confirma el crédito cuando Horizon devuelve el mismo pago (monto, activo,
 * destino, memo y cuenta). Repetir el mismo sobre devuelve el recibo ya
 * guardado y no inserta otra fila.
 */
export async function submitPayment(ports: PaymentPorts, input: { intentId: string; signedXdr: string }): Promise<PaymentReceipt> {
  const payment = await loadForSubmit(ports, input.intentId.toLowerCase());
  if (payment.status === "confirmed" || payment.status === "failed") return toReceipt(payment);

  const signed = parseSigned(input.signedXdr);
  if (signed.hash !== payment.txHash) {
    throw new ApiError("INTENT_MISMATCH", "La transacción firmada no es la que se preparó.");
  }
  if (!sameFacts(signed, payment)) {
    throw new ApiError("INTEGRITY_ERROR", "El pago guardado no coincide con la transacción. No se envió.");
  }
  if (payment.status === "prepared" && ports.now() > payment.expiresAt) {
    throw new ApiError("INTENT_EXPIRED", "La preparación venció: prepárala de nuevo.");
  }

  if (payment.status === "submitted") {
    return settle(ports, payment, await ports.chain.read(payment.txHash));
  }

  const marked = await ports.db.transaction(async (tx) => {
    const ok = await markPaymentSubmitted(tx, payment.id);
    if (ok) await setIntentState(tx, payment.intentId, "submitted");
    return ok;
  });
  if (!marked) {
    const fresh = (await getPaymentByIntent(ports.db, payment.intentId)) ?? payment;
    if (fresh.status === "confirmed" || fresh.status === "failed") return toReceipt(fresh);
    return settle(ports, fresh, await ports.chain.read(fresh.txHash));
  }

  const sent = await ports.chain.submit(input.signedXdr);
  return settle(ports, { ...payment, status: "submitted" }, sent);
}

/** Consulta el recibo y, si sigue enviado, vuelve a leer la red sin reenviar. */
export async function paymentState(ports: PaymentPorts, txHash: string): Promise<PaymentReceipt> {
  const payment = await getPaymentByTx(ports.db, txHash);
  if (!payment || payment.deploymentId !== ports.deploymentId) {
    throw new ApiError("PAYMENT_NOT_FOUND", "No hay un pago con ese hash.");
  }
  if (payment.status === "confirmed" || payment.status === "failed" || payment.status === "prepared") return toReceipt(payment);
  return settle(ports, payment, await ports.chain.read(payment.txHash));
}

async function settle(ports: PaymentPorts, payment: PaymentRow, result: ChainResult): Promise<PaymentReceipt> {
  if (result.state === "success") {
    if (result.txHash !== payment.txHash || !sameFacts(result.observed, payment)) {
      throw new ApiError("INTEGRITY_ERROR", "La transacción en la red no coincide con el pago preparado. No se registró.");
    }
    const credited = await ports.db.transaction(async (tx) => {
      const ok = await confirmPayment(tx, payment, result.ledger);
      if (ok) await setIntentState(tx, payment.intentId, "confirmed");
      return ok;
    });
    if (!credited) {
      throw new ApiError("INTEGRITY_ERROR", "La transacción en la red no coincide con el pago preparado. No se registró.");
    }
    return toReceipt((await getPaymentByTx(ports.db, payment.txHash)) ?? payment);
  }
  if (result.state === "failed") {
    const code = FAILURE_TEXT[result.code] ? result.code : "rejected";
    await ports.db.transaction(async (tx) => {
      await markPaymentFailed(tx, payment.id, code);
      await setIntentState(tx, payment.intentId, "failed");
    });
    return toReceipt((await getPaymentByTx(ports.db, payment.txHash)) ?? { ...payment, status: "failed", failureReason: code });
  }
  return toReceipt(payment);
}

function parseRequest(input: unknown): PaymentRequest {
  try {
    return parsePaymentRequest(input);
  } catch (error) {
    if (error instanceof PaymentInputError) throw new ApiError("INVALID_INPUT", error.message);
    throw error;
  }
}

async function resolveDestination(ports: PaymentPorts, request: PaymentRequest): Promise<string> {
  if (request.purpose === "tip") return request.destination;
  if (!ports.treasury) {
    throw new ApiError("INTEGRITY_ERROR", "Los pagos de patrocinio no están configurados: falta PRAEV_TREASURY_ADDRESS.");
  }
  return ports.treasury;
}

async function assertReference(ports: PaymentPorts, facts: PaymentRequest): Promise<void> {
  if (facts.purpose === "sponsor" && facts.referenceType === "question") {
    if (!(await questionIsPublic(ports.db, ports.deploymentId, facts.referenceId))) {
      throw new ApiError("QUESTION_NOT_FOUND", "La pregunta no existe.");
    }
    return;
  }
  if (facts.purpose === "sponsor" && facts.referenceType === "proposal") {
    if (!(await proposalIsOpen(ports.db, facts.referenceId))) {
      throw new ApiError("QUESTION_NOT_FOUND", "La propuesta no existe o ya no admite patrocinio.");
    }
    return;
  }
  if (!(await makerHasForecast(ports.db, facts.referenceId))) {
    throw new ApiError("INVALID_INPUT", "Esa cuenta no tiene una tesis sellada en praev. La propina reconoce trabajo ya publicado, no un resultado.");
  }
  if (facts.questionId && !(await questionIsPublic(ports.db, ports.deploymentId, facts.questionId))) {
    throw new ApiError("QUESTION_NOT_FOUND", "La pregunta no existe.");
  }
}

async function requireAccount(ports: PaymentPorts, address: string, missing: string): Promise<AccountView> {
  const account = await ports.chain.inspect(address);
  if (!account) throw new ApiError("INVALID_INPUT", missing);
  return account;
}

function assertFunds(facts: PaymentRequest, source: AccountView, dest: AccountView): void {
  const price = priceStroops(facts.purpose, facts.asset);
  const native = amountToStroops(source.native);
  if (facts.asset === "USDC") {
    if (source.usdc === null) {
      throw new ApiError(
        "TRUSTLINE_REQUIRED",
        "Tu cuenta no tiene línea de confianza para USDC de Circle en testnet (emisor GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5). Ábrela en la wallet, pide USDC de prueba en el faucet de Circle y vuelve a preparar.",
      );
    }
    if (dest.usdc === null) {
      const who = facts.purpose === "sponsor" ? "La cuenta que recibe el patrocinio" : "La cuenta del maker";
      throw new ApiError(
        "TRUSTLINE_REQUIRED",
        `${who} no tiene línea de confianza para USDC de Circle en testnet (emisor GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5). Sin esa línea Stellar rechaza el pago.`,
      );
    }
    if (amountToStroops(source.usdc) < price) {
      throw new ApiError("INVALID_INPUT", `Saldo insuficiente de USDC. Este pago cuesta ${facts.amount} USDC de testnet.`);
    }
    if (native < PAYMENT_FEE_STROOPS + MIN_NATIVE_LEFT_STROOPS) {
      throw new ApiError("INVALID_INPUT", "Saldo insuficiente de XLM para la comisión y la reserva de la cuenta.");
    }
    return;
  }
  if (native < price + PAYMENT_FEE_STROOPS + MIN_NATIVE_LEFT_STROOPS) {
    throw new ApiError("INVALID_INPUT", `Saldo insuficiente de XLM. Este pago cuesta ${facts.amount} XLM de testnet, más la comisión y la reserva de la cuenta.`);
  }
}

async function loadForSubmit(ports: PaymentPorts, intentId: string): Promise<PaymentRow> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(intentId)) {
    throw new ApiError("INVALID_INPUT", "intentId inválido.");
  }
  const intent = await getIntent(ports.db, intentId);
  if (!intent || intent.action !== "payment" || intent.deploymentId !== ports.deploymentId) {
    throw new ApiError("INTENT_NOT_FOUND", "No existe esa preparación de pago.");
  }
  const payment = await getPaymentByIntent(ports.db, intentId);
  if (!payment || payment.txHash !== intent.txHash) {
    throw new ApiError("INTEGRITY_ERROR", "La preparación de pago está incompleta.");
  }
  return payment;
}

function parseSigned(xdr: string): ObservedPayment {
  try {
    return parsePaymentEnvelope(xdr, { requireSignature: true });
  } catch (error) {
    if (error instanceof PaymentTxError) throw new ApiError("INVALID_XDR", error.message);
    throw new ApiError("INVALID_XDR", "El XDR no es una transacción válida de testnet.");
  }
}

function sameFacts(observed: ObservedPayment, payment: PaymentRow): boolean {
  let amount: string;
  try {
    amount = canonicalAmount(observed.amount);
  } catch {
    return false;
  }
  return (
    observed.source === payment.payer &&
    observed.destination === payment.destination &&
    observed.asset === payment.asset &&
    observed.issuer === payment.assetIssuer &&
    amount === payment.amount &&
    observed.memoHash === payment.memoHash
  );
}

function viewOf(payment: PaymentRow): PaymentView {
  return {
    purpose: payment.purpose,
    asset: payment.asset,
    assetIssuer: payment.assetIssuer,
    amount: payment.amount,
    payer: payment.payer,
    destination: payment.destination,
    referenceType: payment.referenceType,
    referenceId: payment.referenceId,
    questionId: payment.questionId,
    memoHash: payment.memoHash,
    memoPreimage: payment.memoPreimage,
  };
}

function toPrepared(payment: PaymentRow, reused: boolean): PreparedPayment {
  return {
    intentId: payment.intentId,
    reused,
    txHash: payment.txHash,
    unsignedXdr: payment.unsignedXdr,
    expiresAt: payment.expiresAt,
    networkPassphrase: TESTNET_PASSPHRASE,
    disclaimer: PAYMENT_DISCLAIMER,
    payment: viewOf(payment),
  };
}

function toReceipt(payment: PaymentRow): PaymentReceipt {
  const reasonCode = payment.status === "failed" ? (payment.failureReason ?? "rejected") : null;
  return {
    state: payment.status,
    txHash: payment.txHash,
    ledger: payment.ledger,
    explorer: explorerTxUrl(payment.txHash),
    disclaimer: PAYMENT_DISCLAIMER,
    reason: reasonCode ? (FAILURE_TEXT[reasonCode] ?? FAILURE_TEXT.rejected!) : null,
    reasonCode,
    payment: { ...viewOf(payment), status: payment.status },
  };
}

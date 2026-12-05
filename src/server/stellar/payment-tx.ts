import "server-only";

import { Account, Asset, Memo, Operation, Transaction, TransactionBuilder, type MemoType } from "@stellar/stellar-sdk";

import { hexToBytes } from "@/lib/hash";
import { TESTNET_PASSPHRASE } from "@/lib/env";
import { CIRCLE_TESTNET_USDC_ISSUER, type AssetCode } from "@/lib/stellar/assets";

/** Una operación de pago, comisión base de la red. */
export const PAYMENT_TX_FEE = "100";

export class PaymentTxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentTxError";
  }
}

export type ObservedPayment = {
  hash: string;
  source: string;
  destination: string;
  asset: AssetCode;
  issuer: string | null;
  amount: string;
  memoHash: string;
  signed: boolean;
};

export function assetOf(code: AssetCode): Asset {
  return code === "XLM" ? Asset.native() : new Asset("USDC", CIRCLE_TESTNET_USDC_ISSUER);
}

/**
 * Arma un pago clásico sin firmar. La passphrase es la de testnet y no se
 * puede cambiar: el hash que guardamos es el que `submit` va a exigir.
 */
export function buildUnsignedPayment(args: {
  source: string;
  sequence: string;
  destination: string;
  asset: AssetCode;
  amount: string;
  memoHash: string;
  maxTime: number;
}): { unsignedXdr: string; txHash: string } {
  const tx = new TransactionBuilder(new Account(args.source, args.sequence), {
    fee: PAYMENT_TX_FEE,
    networkPassphrase: TESTNET_PASSPHRASE,
    timebounds: { minTime: 0, maxTime: args.maxTime },
  })
    .addOperation(
      Operation.payment({
        destination: args.destination,
        asset: assetOf(args.asset),
        amount: args.amount,
      }),
    )
    .addMemo(Memo.hash(Buffer.from(hexToBytes(args.memoHash))))
    .build();
  return { unsignedXdr: tx.toXDR(), txHash: Buffer.from(tx.hash()).toString("hex") };
}

/** Hash de cualquier sobre de testnet (también fee-bump), para reconsultar la red. */
export function transactionHash(xdr: string): string {
  try {
    const tx = TransactionBuilder.fromXDR(xdr, TESTNET_PASSPHRASE);
    return Buffer.from(tx.hash()).toString("hex");
  } catch {
    throw new PaymentTxError("El XDR no es una transacción válida de testnet.");
  }
}

/**
 * Lee el único pago del sobre. Rechaza fee-bump, otra red ilegible, más de
 * una operación y cualquier activo que no sea XLM o USDC de Circle en testnet.
 */
export function parsePaymentEnvelope(xdr: string, opts: { requireSignature: boolean }): ObservedPayment {
  let tx;
  try {
    tx = TransactionBuilder.fromXDR(xdr, TESTNET_PASSPHRASE);
  } catch {
    throw new PaymentTxError("El XDR no es una transacción válida de testnet.");
  }
  if (!(tx instanceof Transaction)) {
    throw new PaymentTxError("No se admiten transacciones fee-bump.");
  }
  if (opts.requireSignature && tx.signatures.length === 0) {
    throw new PaymentTxError("La transacción no está firmada.");
  }
  if (tx.operations.length !== 1) {
    throw new PaymentTxError("La transacción debe tener un solo pago.");
  }
  const op = tx.operations[0];
  if (!op || op.type !== "payment") {
    throw new PaymentTxError("La transacción debe tener un solo pago.");
  }
  const asset = readAsset(op.asset);
  return {
    hash: Buffer.from(tx.hash()).toString("hex"),
    source: tx.source,
    destination: op.destination,
    asset: asset.code,
    issuer: asset.issuer,
    amount: op.amount,
    memoHash: readMemoHash(tx.memo),
    signed: tx.signatures.length > 0,
  };
}

function readAsset(asset: Asset): { code: AssetCode; issuer: string | null } {
  if (asset.isNative()) return { code: "XLM", issuer: null };
  const code = asset.getCode();
  const issuer = asset.getIssuer();
  if (code === "USDC" && issuer === CIRCLE_TESTNET_USDC_ISSUER) return { code: "USDC", issuer };
  throw new PaymentTxError("El activo no es XLM ni USDC de Circle en testnet.");
}

function readMemoHash(memo: { type: MemoType; value?: unknown } | null): string {
  if (!memo || memo.type !== "hash") {
    throw new PaymentTxError("La transacción no trae el memo hash de praev.");
  }
  const value = memo.value;
  const bytes = Buffer.isBuffer(value) ? value : value instanceof Uint8Array ? Buffer.from(value) : null;
  if (!bytes || bytes.length !== 32) throw new PaymentTxError("Memo hash inválido.");
  return bytes.toString("hex");
}

/**
 * Dos pagos reales en testnet (XLM y USDC de Circle) con cuentas nuevas.
 * No usa las llaves del operador: las genera, las usa en memoria y no las imprime.
 * Salida: un JSON con direcciones públicas y enlaces de stellar.expert.
 *
 *   npm run payment:e2e
 */
import { Account, Asset, Keypair, Operation, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";

import { paymentMemoHash, paymentMemoPreimage, priceAmount } from "@/domain/payments/payment";
import { TESTNET_PASSPHRASE } from "@/lib/env";
import { FRIENDBOT_URL, HORIZON_TESTNET } from "@/lib/funding";
import { CIRCLE_TESTNET_USDC_ISSUER } from "@/lib/stellar/assets";
import { explorerTxUrl } from "@/lib/stellar/deployment";
import { horizonPaymentChain, submitSignedTransaction } from "@/server/stellar/horizon-payments";
import { buildUnsignedPayment } from "@/server/stellar/payment-tx";

const USDC = new Asset("USDC", CIRCLE_TESTNET_USDC_ISSUER);
const QUESTION = crypto.randomUUID();

function log(message: string) {
  process.stderr.write(`${message}\n`);
}

async function friendbot(address: string) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const response = await fetch(`${FRIENDBOT_URL}/?addr=${encodeURIComponent(address)}`);
    if (response.ok) return;
    const text = await response.text();
    log(`Friendbot intento ${attempt} respondió ${response.status}: ${text.slice(0, 180)}`);
    await delay(2000 * attempt);
  }
  throw new Error(`Friendbot no fondeó ${address}`);
}

async function delay(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForAccount(address: string) {
  const chain = horizonPaymentChain();
  for (let i = 0; i < 15; i++) {
    const account = await chain.inspect(address);
    if (account) return account;
    await delay(1000);
  }
  throw new Error(`La cuenta ${address} no apareció en Horizon`);
}

async function submit(xdr: string) {
  const sent = await submitSignedTransaction(HORIZON_TESTNET, xdr);
  if (sent.state === "success") return sent;
  if (sent.state === "failed") throw new Error(`La transacción falló: ${sent.code}`);
  const txHash = Buffer.from(TransactionBuilder.fromXDR(xdr, TESTNET_PASSPHRASE).hash()).toString("hex");
  for (let i = 0; i < 10; i++) {
    await delay(1500);
    const response = await fetch(`${HORIZON_TESTNET}/transactions/${txHash}`);
    if (response.status === 404) continue;
    const body = (await response.json()) as { successful?: boolean; ledger?: number; envelope_xdr?: string };
    if (body.successful === true && typeof body.ledger === "number") {
      return { state: "success" as const, ledger: body.ledger, hash: txHash, envelopeXdr: body.envelope_xdr ?? "" };
    }
    if (response.ok && body.successful === false) throw new Error("La transacción falló en un ledger");
  }
  throw new Error("La transacción no entró en un ledger a tiempo");
}

async function pay(args: {
  source: Keypair;
  destination: string;
  asset: "XLM" | "USDC";
  purpose: "sponsor" | "tip";
  referenceType: "question" | "maker";
  referenceId: string;
  questionId: string | null;
}) {
  const account = await waitForAccount(args.source.publicKey());
  const amount = priceAmount(args.purpose, args.asset);
  const preimage = paymentMemoPreimage({
    purpose: args.purpose,
    asset: args.asset,
    amount,
    payer: args.source.publicKey(),
    destination: args.destination,
    referenceType: args.referenceType,
    referenceId: args.referenceId,
    questionId: args.questionId,
  });
  const memoHash = await paymentMemoHash(preimage);
  const built = buildUnsignedPayment({
    source: args.source.publicKey(),
    sequence: account.sequence,
    destination: args.destination,
    asset: args.asset,
    amount,
    memoHash,
    maxTime: Math.floor(Date.now() / 1000) + 300,
  });
  const tx = TransactionBuilder.fromXDR(built.unsignedXdr, TESTNET_PASSPHRASE);
  if (!(tx instanceof Transaction)) throw new Error("sobre inesperado");
  tx.sign(args.source);
  const sent = await submit(tx.toXDR());
  const read = await horizonPaymentChain().read(sent.hash);
  if (read.state !== "success") throw new Error(`No se pudo releer ${sent.hash} (${read.state})`);
  if (read.observed.amount !== amount || read.observed.asset !== args.asset || read.observed.memoHash !== memoHash) {
    throw new Error(`La red no devolvió el pago esperado para ${sent.hash}`);
  }
  if (read.observed.destination !== args.destination || read.observed.source !== args.source.publicKey()) {
    throw new Error(`Origen o destino distintos en ${sent.hash}`);
  }
  return { hash: sent.hash, ledger: read.ledger, amount, asset: args.asset, memoHash, preimage, explorer: explorerTxUrl(sent.hash) };
}

async function changeTrust(source: Keypair) {
  const account = await waitForAccount(source.publicKey());
  const tx = new TransactionBuilder(new Account(source.publicKey(), account.sequence), {
    fee: "100",
    networkPassphrase: TESTNET_PASSPHRASE,
  })
    .addOperation(Operation.changeTrust({ asset: USDC }))
    .setTimeout(120)
    .build();
  tx.sign(source);
  const sent = await submit(tx.toXDR());
  log(`Trustline ${source.publicKey()} → ${sent.hash}`);
  return sent.hash;
}

async function requestUsdc(address: string): Promise<string> {
  const attempts: { url: string; body: unknown }[] = [
    { url: "https://faucet.circle.com/api/faucet", body: { address, blockchain: "stellar-testnet" } },
    { url: "https://faucet.circle.com/api/drips", body: { address, blockchain: "stellar-testnet", usdc: true } },
  ];
  const errors: string[] = [];
  for (const attempt of attempts) {
    try {
      const response = await fetch(attempt.url, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(attempt.body),
        signal: AbortSignal.timeout(30_000),
      });
      const text = await response.text();
      if (response.ok) return `faucet ${response.status}: ${text.slice(0, 160)}`;
      errors.push(`${attempt.url} → ${response.status} ${text.slice(0, 160)}`);
    } catch (error) {
      errors.push(`${attempt.url} → ${error instanceof Error ? error.message : "error"}`);
    }
  }
  throw new Error(errors.join(" | "));
}

async function buyUsdc(source: Keypair): Promise<string> {
  const account = await waitForAccount(source.publicKey());
  const tx = new TransactionBuilder(new Account(source.publicKey(), account.sequence), {
    fee: "10000",
    networkPassphrase: TESTNET_PASSPHRASE,
  })
    .addOperation(
      Operation.pathPaymentStrictReceive({
        sendAsset: Asset.native(),
        sendMax: "50",
        destination: source.publicKey(),
        destAsset: USDC,
        destAmount: "2",
      }),
    )
    .setTimeout(120)
    .build();
  tx.sign(source);
  const sent = await submit(tx.toXDR());
  return sent.hash;
}

async function waitForUsdc(address: string) {
  const chain = horizonPaymentChain();
  for (let i = 0; i < 20; i++) {
    const account = await chain.inspect(address);
    if (account?.usdc && Number(account.usdc) >= 1) return account.usdc;
    await delay(3000);
  }
  return null;
}

async function assertIssuer() {
  const url = `${HORIZON_TESTNET}/assets?asset_code=USDC&asset_issuer=${CIRCLE_TESTNET_USDC_ISSUER}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Horizon no conoce el activo USDC (${response.status})`);
  const body = (await response.json()) as { _embedded?: { records?: unknown[] } };
  const count = body._embedded?.records?.length ?? 0;
  if (count < 1) throw new Error("El emisor de USDC de Circle no aparece en Horizon testnet");
}

async function main() {
  await assertIssuer();
  const source = Keypair.random();
  const destination = Keypair.random();
  log(`Pagador ${source.publicKey()}`);
  log(`Destino ${destination.publicKey()}`);
  await friendbot(source.publicKey());
  await friendbot(destination.publicKey());
  await waitForAccount(source.publicKey());
  await waitForAccount(destination.publicKey());

  const xlm = await pay({
    source,
    destination: destination.publicKey(),
    asset: "XLM",
    purpose: "sponsor",
    referenceType: "question",
    referenceId: QUESTION,
    questionId: QUESTION,
  });
  log(`XLM ${xlm.explorer}`);

  const trustSource = await changeTrust(source);
  const trustDestination = await changeTrust(destination);

  let usdcFunding: { method: string; detail: string };
  try {
    const detail = await requestUsdc(source.publicKey());
    usdcFunding = { method: "circle-faucet", detail };
  } catch (error) {
    log(`Faucet no disponible (${error instanceof Error ? error.message : "error"}). Compro USDC en el DEX de testnet.`);
    const hash = await buyUsdc(source);
    usdcFunding = { method: "path-payment-strict-receive", detail: explorerTxUrl(hash) };
  }
  const balance = await waitForUsdc(source.publicKey());
  if (!balance) throw new Error("La cuenta no recibió USDC de Circle");

  const usdc = await pay({
    source,
    destination: destination.publicKey(),
    asset: "USDC",
    purpose: "tip",
    referenceType: "maker",
    referenceId: destination.publicKey(),
    questionId: null,
  });
  log(`USDC ${usdc.explorer}`);

  process.stdout.write(
    `${JSON.stringify(
      {
        network: "testnet",
        value: "none",
        issuer: CIRCLE_TESTNET_USDC_ISSUER,
        payer: source.publicKey(),
        destination: destination.publicKey(),
        dbRecorded: false,
        note: "Cuentas generadas para esta evidencia. No hay fila en la base del operador: el script no usa sus llaves ni su Postgres.",
        xlm,
        usdc,
        usdcBalance: balance,
        usdcFunding,
        trustlines: { source: explorerTxUrl(trustSource), destination: explorerTxUrl(trustDestination) },
      },
      null,
      2,
    )}\n`,
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "falló el pago de prueba"}\n`);
  process.exit(1);
});

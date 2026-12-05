import "server-only";

import { mergeActivity, type ActivityEvent } from "@/lib/activity";
import { trimAmount } from "@/lib/pay-copy";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { findDeploymentId } from "@/server/db/deployments";
import { toSafeInt, type Db } from "@/server/db/sql";

type Mode = "LIVE" | "DEMO";

/**
 * Últimos pronósticos sellados y pagos confirmados del despliegue oficial. Solo columnas públicas
 * (nunca `thesis_payloads`): lo que ya está en la cadena y en el indexador.
 */
export async function loadActivity(db: Db, limit = 5): Promise<ActivityEvent[]> {
  const deploymentId = await findDeploymentId(db, DEPLOYMENT);
  if (!deploymentId) return [];
  return loadActivityFor(db, deploymentId, limit);
}

export async function loadActivityFor(db: Db, deploymentId: string, limit = 5): Promise<ActivityEvent[]> {
  const forecasts = await db.query<{ tx_hash: string; address: string; ledger_time: unknown; question_id: string; mode: Mode; title: string | null }>(
    `select f.tx_hash, f.address, f.ledger_time, f.question_id, q.mode, q.spec->>'title' as title
     from forecasts f join questions q on q.id = f.question_id
     where q.deployment_id = $1::uuid
     order by f.ledger_time desc
     limit $2::int`,
    [deploymentId, limit],
  );
  const payments = await db.query<{
    tx_hash: string;
    payer: string;
    purpose: "sponsor" | "tip";
    asset_code: string;
    amount: string;
    confirmed_at: unknown;
    question_id: string | null;
    mode: Mode | null;
    title: string | null;
  }>(
    `select p.tx_hash, p.payer, p.purpose, p.asset_code, p.amount,
            extract(epoch from p.confirmed_at)::bigint as confirmed_at, p.question_id, q.mode, q.spec->>'title' as title
     from payments p left join questions q on q.id = p.question_id
     where p.deployment_id = $1::uuid and p.status = 'confirmed' and p.confirmed_at is not null
     order by p.confirmed_at desc
     limit $2::int`,
    [deploymentId, limit],
  );
  return mergeActivity(
    [
      ...forecasts.map((row): ActivityEvent => ({
        kind: "forecast",
        address: row.address,
        txHash: row.tx_hash,
        at: toSafeInt(row.ledger_time, "ledger_time"),
        questionId: row.question_id,
        title: row.title,
        mode: row.mode,
        amountLabel: null,
      })),
      ...payments.map((row): ActivityEvent => ({
        kind: row.purpose,
        address: row.payer,
        txHash: row.tx_hash,
        at: toSafeInt(row.confirmed_at, "confirmed_at"),
        questionId: row.question_id,
        title: row.title,
        mode: row.mode,
        amountLabel: `${trimAmount(row.amount)} ${row.asset_code}`,
      })),
    ],
    limit,
  );
}

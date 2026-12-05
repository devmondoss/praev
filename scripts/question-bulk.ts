/**
 * Carga un catálogo de preguntas (mismo camino que `question:create`):
 *   npm run question:bulk -- --dry-run
 *   npm run question:bulk -- --limit 5
 *   npm run question:bulk -- --only <uuid>[,<uuid>]
 *   npm run question:bulk
 *
 * `--dry-run` solo valida: no abre la base ni firma nada. Sin esa bandera,
 * omite las que ya están creadas (mismo id o mismo título) y publica el resto
 * con la identidad `curator` del keystore. Una fuente sin adaptador no bloquea
 * la creación: se guarda el ancla de control (5000 bps) y la resuelve el operador.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { loadEnvConfig } from "@next/env";

import { selectSpecs } from "@/domain/questions/catalog";
import { QuestionSpecError, hashQuestionSpec, parseQuestionSpec, type QuestionSpec } from "@/domain/questions/spec";
import { parseServerEnv } from "@/lib/env";
import { DEPLOYMENT, explorerTxUrl } from "@/lib/stellar/deployment";
import { liveAdapter } from "@/server/oracle/fetchers";
import { ensureDeployment } from "@/server/db/deployments";
import type { Db } from "@/server/db/sql";
import { planAnchor, persistAnchor, type AnchorPlan } from "@/server/questions/anchor";
import { createQuestion } from "@/server/questions/create";
import { keystoreQuestionChain } from "@/server/stellar/question-chain";

import { openOperatorDb } from "./lib/operator-db";

const CONTROL: AnchorPlan = {
  anchor: { probabilityBps: 5000, method: "control", sampleSize: 0, horizon: 0, base: null, requiredChange: null },
  evidence: [],
};

type Args = { dryRun: boolean; file: string; limit?: number; only: string[] };

function parseArgs(argv: string[]): Args {
  const args: Args = { dryRun: false, file: path.join("data", "questions", "catalogo-2026-12.json"), only: [] };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === "--dry-run") {
      args.dryRun = true;
      continue;
    }
    if (flag === "--limit") {
      args.limit = Number(argv[++i]);
      continue;
    }
    if (flag === "--only") {
      const value = argv[++i];
      if (!value) throw new Error("--only exige un id");
      args.only.push(...value.split(",").map((id) => id.trim()).filter((id) => id !== ""));
      continue;
    }
    if (flag === "--file") {
      const value = argv[++i];
      if (!value) throw new Error("--file exige una ruta");
      args.file = value;
      continue;
    }
    throw new Error(`opción desconocida: ${flag}`);
  }
  return args;
}

function readCatalog(file: string): unknown[] {
  const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(parsed)) throw new Error(`${file} no es un array JSON`);
  return parsed;
}

async function anchorFor(spec: QuestionSpec, now: () => number): Promise<AnchorPlan> {
  if (liveAdapter(spec) === null) return CONTROL;
  try {
    return await planAnchor(spec, { now });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("sin método de ancla")) return CONTROL;
    throw error;
  }
}

async function hasBaseline(db: Db, id: string): Promise<boolean> {
  const rows = await db.query<{ question_id: string }>(`select question_id from baselines where question_id = $1::uuid`, [id]);
  return rows.length > 0;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const selected = selectSpecs(
    readCatalog(args.file).map((row, index) => {
      const id = row && typeof row === "object" && "id" in row && typeof row.id === "string" ? row.id : "";
      return { row, index, id };
    }),
    { limit: args.limit, only: args.only },
  );

  const invalid: { index: number; id: string; message: string }[] = [];
  const specs: { spec: QuestionSpec; index: number }[] = [];
  for (const item of selected) {
    try {
      specs.push({ spec: parseQuestionSpec(item.row), index: item.index });
    } catch (error) {
      invalid.push({
        index: item.index,
        id: item.id,
        message: error instanceof QuestionSpecError || error instanceof Error ? error.message : String(error),
      });
    }
  }

  const routes = { bcrp: 0, senamhi: 0, manual: 0 };
  for (const { spec } of specs) {
    const adapter = liveAdapter(spec);
    routes[adapter ?? "manual"] += 1;
  }

  if (args.dryRun) {
    console.log(JSON.stringify({ dryRun: true, file: args.file, selected: selected.length, valid: specs.length, invalid: invalid.length, routes, errors: invalid }, null, 2));
    if (invalid.length > 0) process.exitCode = 1;
    return;
  }
  if (invalid.length > 0) {
    console.error(JSON.stringify({ valid: specs.length, invalid }, null, 2));
    throw new Error(`${invalid.length} spec(s) inválida(s); no se escribió nada`);
  }

  loadEnvConfig(process.cwd());
  const env = parseServerEnv(process.env);
  const url = env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;
  if (!url) throw new Error("falta DATABASE_URL");
  if (!env.PRAEV_RESOLVER_ADDRESS) throw new Error("falta PRAEV_RESOLVER_ADDRESS");
  if (env.PRAEV_CURATOR_ADDRESS && env.PRAEV_CURATOR_ADDRESS !== DEPLOYMENT.curator) {
    throw new Error("PRAEV_CURATOR_ADDRESS no coincide con el curador de deployment.json");
  }

  const now = () => Math.floor(Date.now() / 1000);
  const handle = await openOperatorDb(url);
  const created: { id: string; outcome: string; tx: string | null }[] = [];
  const skipped: { id: string; reason: string }[] = [];
  const failed: { id: string; message: string }[] = [];
  try {
    const db = handle.db;
    const deploymentId = await ensureDeployment(db, DEPLOYMENT);
    const chain = keystoreQuestionChain({
      rpcUrl: env.STELLAR_RPC_URL,
      keyName: process.env.PRAEV_CURATOR_KEY ?? "curator",
      curator: DEPLOYMENT.curator,
    });
    for (const { spec } of specs) {
      try {
        const parsed = await hashQuestionSpec(spec);
        const existing = await db.query<{ id: string; spec_hash: string; status: string; title: string }>(
          `select id, spec_hash, status, spec->>'title' as title
             from questions
            where deployment_id = $1::uuid and (id = $2::uuid or spec->>'title' = $3)`,
          [deploymentId, spec.id, spec.title],
        );
        const sameTitle = existing.find((row) => row.title === spec.title && row.id !== spec.id);
        if (sameTitle) {
          skipped.push({ id: spec.id, reason: `ya existe con el mismo título (${sameTitle.id})` });
          continue;
        }
        const sameId = existing.find((row) => row.id === spec.id);
        if (sameId && sameId.spec_hash !== parsed.specHash) {
          throw new Error(`el id ${spec.id} ya existe con otra spec`);
        }
        if (sameId && sameId.status !== "DRAFT" && (await hasBaseline(db, spec.id))) {
          skipped.push({ id: spec.id, reason: "ya creada" });
          continue;
        }

        const anchorPlan = await anchorFor(spec, now);
        if (!sameId || sameId.status === "DRAFT") {
          const result = await createQuestion(
            { db, deploymentId, chain, curator: DEPLOYMENT.curator, resolver: env.PRAEV_RESOLVER_ADDRESS, now },
            spec,
          );
          await persistAnchor(db, spec, anchorPlan, now());
          created.push({ id: spec.id, outcome: result.outcome, tx: result.txHash });
          console.error(`${spec.id} ${result.outcome}${result.txHash ? ` ${explorerTxUrl(result.txHash)}` : ""}`);
        } else {
          await persistAnchor(db, spec, anchorPlan, now());
          created.push({ id: spec.id, outcome: "anchor_only", tx: null });
        }
      } catch (error) {
        failed.push({ id: spec.id, message: error instanceof Error ? error.message : String(error) });
        console.error(`${spec.id} ✘ ${error instanceof Error ? error.message : error}`);
      }
    }
  } finally {
    await handle.end();
  }

  console.log(JSON.stringify({ dryRun: false, file: args.file, selected: specs.length, routes, created: created.length, skipped: skipped.length, failed: failed.length, createdIds: created, skippedIds: skipped, errors: failed }, null, 2));
  if (failed.length > 0) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

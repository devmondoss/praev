// HU-19: proyección de eventos de la cadena e indexador con cursor real,
// contra Postgres de verdad (PGlite) y un RPC falso paginado.
import { beforeEach, describe, expect, it } from "vitest";

import { hashQuestionSpec } from "@/domain/questions/spec";
import { chainIdFromUuid, hexToBytes } from "@/lib/hash";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { cursorLedger, IndexerGapError, runIndexer } from "@/server/chain/indexer";
import { ensureDeployment } from "@/server/db/deployments";
import { getQuestion, insertQuestion } from "@/server/db/questions";
import type { Db } from "@/server/db/sql";
import { getSyncState } from "@/server/db/sync";
import { insertThesisPayload, listRevealedTheses } from "@/server/db/theses";
import { sealThesis } from "@/domain/forecasts/thesis";
import type { ContractEvent } from "@/server/stellar/bindings";

import { cursorAt, type FakeEvent, pagedSource, parserFor, rawEvent } from "../helpers/chain";
import { migratedDb } from "../helpers/pglite";
import { fx } from "../helpers/specs";

const MAKER = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const hex = (c: string) => c.repeat(64).slice(0, 64);

let db: Db;
let deploymentId: string;
let chainId: string;
let specHash: string;

beforeEach(async () => {
  db = await migratedDb();
  deploymentId = await ensureDeployment(db, DEPLOYMENT);
  const hashed = await hashQuestionSpec(fx());
  specHash = hashed.specHash;
  chainId = await chainIdFromUuid(fx().id);
  await insertQuestion(db, { deploymentId, specBytes: hashed.bytes, specHash, status: "DRAFT" });
});

const created = (): ContractEvent => ({
  name: "QuestionCreated",
  data: { id: hexToBytes(chainId), spec_hash: hexToBytes(specHash) },
});
const forecast = (seq: number, commitment: string, forecaster = MAKER): ContractEvent => ({
  name: "ForecastSubmitted",
  data: { id: hexToBytes(chainId), forecaster, seq, commitment: hexToBytes(commitment), submitted_at: BigInt(500 + seq) },
});
const resolved = (outcome: number, evidence: string): ContractEvent => ({
  name: "QuestionResolved",
  data: { id: hexToBytes(chainId), outcome, evidence_hash: hexToBytes(evidence), resolved_at: BigInt(2000) },
});

const ev = (n: number, ledger: number, event: ContractEvent): FakeEvent => ({
  id: `${n}`.padStart(19, "0") + "-0000000000",
  ledger,
  time: 1000 + ledger,
  txHash: hex(String(n)),
  event,
});

function indexer(events: FakeEvent[], pages: Parameters<typeof pagedSource>[0], extra: { full?: boolean; pageSize?: number } = {}) {
  const paged = pagedSource(pages);
  return {
    paged,
    run: () =>
      runIndexer({
        db,
        deploymentId,
        contractId: DEPLOYMENT.contractId,
        deployLedger: 10,
        source: paged.source,
        parser: parserFor(events),
        ...extra,
      }),
  };
}

describe("cursorLedger", () => {
  it("lee el ledger del TOID del cursor", () => {
    expect(cursorLedger(cursorAt(5_969_981))).toBe(5_969_981);
    expect(() => cursorLedger("no-es-un-cursor")).toThrow(/inesperado/);
  });
});

describe("proyección", () => {
  it("abre la pregunta, guarda las tesis selladas y la resolución, y es idempotente", async () => {
    const events = [ev(1, 20, created()), ev(2, 30, forecast(1, hex("a"))), ev(3, 40, resolved(1, hex("b")))];
    const page = { events: events.map(rawEvent), cursor: cursorAt(100) };
    const first = await indexer(events, [page]).run();
    expect(first).toMatchObject({ events: 3, projected: 3, duplicates: 0, orphans: 0, unknown: 0, conflicts: [] });

    const question = await getQuestion(db, fx().id);
    expect(question).toMatchObject({ status: "RESOLVED", createdTx: hex("1") });
    const [f] = await db.query<{ commitment: string; ledger_time: unknown }>(`select commitment, ledger_time from forecasts`);
    expect(f).toMatchObject({ commitment: hex("a") });
    expect(Number(f!.ledger_time)).toBe(501);
    const [r] = await db.query<{ outcome: unknown; evidence_hash: string }>(`select outcome, evidence_hash from resolutions`);
    expect(Number(r!.outcome)).toBe(1);
    expect(r!.evidence_hash).toBe(hex("b"));

    // Releer todo no duplica nada.
    const again = await indexer(events, [page], { full: true }).run();
    expect(again).toMatchObject({ events: 3, projected: 0, duplicates: 3, conflicts: [] });
    const [count] = await db.query<{ n: unknown }>(`select count(*) as n from chain_events`);
    expect(Number(count!.n)).toBe(3);
  });

  it("un evento invalidado guarda outcome 2 y deja la pregunta INVALID", async () => {
    const invalid: ContractEvent = {
      name: "QuestionInvalidated",
      data: { id: hexToBytes(chainId), outcome: 2, evidence_hash: hexToBytes(hex("c")), resolved_at: BigInt(2000) },
    };
    const events = [ev(1, 20, created()), ev(2, 50, invalid)];
    await indexer(events, [{ events: events.map(rawEvent) }]).run();
    expect((await getQuestion(db, fx().id))!.status).toBe("INVALID");
    const [r] = await db.query<{ outcome: unknown }>(`select outcome from resolutions`);
    expect(Number(r!.outcome)).toBe(2);
  });

  it("un evento de una pregunta desconocida queda guardado crudo como huérfano y se reproyecta después", async () => {
    await db.query(`delete from questions`);
    const events = [ev(1, 20, created()), ev(2, 30, forecast(1, hex("a")))];
    const page = { events: events.map(rawEvent) };
    const first = await indexer(events, [page]).run();
    expect(first).toMatchObject({ orphans: 2, projected: 0 });
    const [raw] = await db.query<{ n: unknown }>(`select count(*) as n from chain_events`);
    expect(Number(raw!.n)).toBe(2);

    const hashed = await hashQuestionSpec(fx());
    await insertQuestion(db, { deploymentId, specBytes: hashed.bytes, specHash, status: "DRAFT" });
    const second = await indexer(events, [page], { full: true }).run();
    expect(second.orphans).toBe(0);
    expect((await getQuestion(db, fx().id))!.status).toBe("OPEN");
    const [f] = await db.query<{ n: unknown }>(`select count(*) as n from forecasts`);
    expect(Number(f!.n)).toBe(1);
  });

  it("un conflicto no se sobrescribe, se informa y no avanza el cursor", async () => {
    const good = [ev(1, 20, created()), ev(2, 30, forecast(1, hex("a")))];
    await indexer(good, [{ events: good.map(rawEvent), cursor: cursorAt(100) }]).run();
    const before = await getSyncState(db, deploymentId);

    // Misma versión del mismo maker con otro compromiso en otra tx: la cadena no puede decir eso.
    const bad = [ev(3, 60, forecast(1, hex("f")))];
    const report = await indexer(bad, [{ events: bad.map(rawEvent), cursor: cursorAt(100) }]).run();
    expect(report.conflicts).toHaveLength(1);
    expect(report.conflicts[0]).toMatch(/otro compromiso/);
    const [f] = await db.query<{ commitment: string }>(`select commitment from forecasts`);
    expect(f!.commitment).toBe(hex("a"));
    expect(await getSyncState(db, deploymentId)).toEqual(before);
  });

  it("un spec_hash distinto en la cadena es un conflicto", async () => {
    const wrong: ContractEvent = {
      name: "QuestionCreated",
      data: { id: hexToBytes(chainId), spec_hash: hexToBytes(hex("9")) },
    };
    const events = [ev(1, 20, wrong)];
    const report = await indexer(events, [{ events: events.map(rawEvent) }]).run();
    expect(report.conflicts[0]).toMatch(/spec_hash/);
    expect((await getQuestion(db, fx().id))!.status).toBe("DRAFT");
  });
});

describe("cursor y reloj", () => {
  it("una página corta no es «al día»: sigue hasta el último ledger del RPC", async () => {
    const pages = [
      { events: [], cursor: cursorAt(40), latestLedger: 100, latestLedgerCloseTime: "1100" },
      { events: [], cursor: cursorAt(80), latestLedger: 100, latestLedgerCloseTime: "1100" },
      { events: [], cursor: cursorAt(100), latestLedger: 100, latestLedgerCloseTime: "1100" },
    ];
    const { run, paged } = indexer([], pages);
    const report = await run();
    expect(report.pages).toBe(3);
    expect(paged.requests[0]).toMatchObject({ startLedger: 10 });
    expect(paged.requests[1]).toMatchObject({ cursor: cursorAt(40) });
    expect(report.state).toEqual({ cursor: cursorAt(100), lastLedger: 100, lastLedgerTime: 1100 });
  });

  it("en páginas intermedias el reloj solo llega al último evento procesado", async () => {
    const events = [ev(1, 20, created()), ev(2, 30, forecast(1, hex("a")))];
    const { run } = indexer(
      events,
      [
        { events: [rawEvent(events[0]!)], cursor: cursorAt(25), latestLedger: 100, latestLedgerCloseTime: "9999" },
        { events: [rawEvent(events[1]!)], cursor: cursorAt(60), latestLedger: 100, latestLedgerCloseTime: "9999" },
        { events: [], cursor: cursorAt(100), latestLedger: 100, latestLedgerCloseTime: "9999" },
      ],
      { pageSize: 1 },
    );
    const report = await run();
    expect(report.pages).toBe(3);
    expect(report.state.lastLedger).toBe(100);
    expect(report.state.lastLedgerTime).toBe(9999);
  });

  it("reanuda desde el cursor guardado, no desde el despliegue", async () => {
    const first = indexer([], [{ cursor: cursorAt(100) }]);
    await first.run();
    const second = indexer([], [{ cursor: cursorAt(100) }]);
    await second.run();
    expect(second.paged.requests[0]).toMatchObject({ cursor: cursorAt(100) });
  });

  it("un cursor fuera de la retención es un hueco, no una sincronía falsa", async () => {
    await indexer([], [{ cursor: cursorAt(100), latestLedger: 100 }]).run();
    await expect(indexer([], [{ cursor: cursorAt(100), oldestLedger: 500, latestLedger: 600 }]).run()).rejects.toThrow(
      IndexerGapError,
    );
    const source = {
      async getEvents() {
        throw new Error("startLedger must be within the ledger range: 500 - 600");
      },
    };
    await expect(
      runIndexer({ db, deploymentId, contractId: DEPLOYMENT.contractId, deployLedger: 10, source, parser: parserFor([]), full: true }),
    ).rejects.toThrow(/fuera de la retención/);
  });

  it("un evento ajeno a la interfaz se cuenta, no se descarta en silencio", async () => {
    const events = [ev(1, 20, created())];
    const raw = rawEvent(events[0]!);
    const report = await indexer([], [{ events: [raw] }]).run(); // parser sin eventos → desconocido
    expect(report).toMatchObject({ events: 1, unknown: 1, projected: 0 });
  });
});

describe("reloj de revelado conectado al indexador", () => {
  it("las tesis se revelan solo cuando el último ledger indexado alcanza el cierre", async () => {
    const sealed = await sealThesis({
      schema: "praev.thesis.v1",
      questionId: fx().id,
      forecaster: MAKER,
      seq: 1,
      kind: "human",
      probabilityBps: 6200,
      anchorBps: 5500,
      factors: [],
      evidence: [],
      changeMyMind: "",
      note: "DEMO",
      informationCutoff: fx().closesAt - 100,
      agent: null,
      salt: "11".repeat(32),
    });
    await insertThesisPayload(db, {
      questionId: fx().id,
      address: MAKER,
      seq: 1,
      commitment: sealed.commitment,
      bytes: sealed.bytes,
      source: "prepare",
    });
    const events = [ev(1, 20, created()), ev(2, 30, forecast(1, sealed.commitment))];
    const page = { events: events.map(rawEvent), cursor: cursorAt(100), latestLedger: 100 };

    await indexer(events, [{ ...page, latestLedgerCloseTime: String(fx().closesAt - 1) }]).run();
    expect(await listRevealedTheses(db, fx().id)).toEqual([]);

    await indexer(events, [{ ...page, latestLedgerCloseTime: String(fx().closesAt) }]).run();
    expect(await listRevealedTheses(db, fx().id)).toHaveLength(1);
  });
});

// HU-38: la verificación recalcula todo y compara con el contrato. Se prueba con
// el ciclo DEMO completo armado con las mismas funciones del producto y con
// cada manipulación posible, que debe marcarse como fallo.
import { beforeEach, describe, expect, it } from "vitest";

import { sealManifest, DEMO_NOTICE } from "@/domain/oracle/manifest";
import { sealThesis } from "@/domain/forecasts/thesis";
import { hashQuestionSpec } from "@/domain/questions/spec";
import { bytesToHex, chainIdFromUuid, sha256Hex } from "@/lib/hash";
import { allVerified, type ChainReader, type ProofInput, verifyProof } from "@/lib/verify";

import { rain } from "../helpers/specs";

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");
const MAKER = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

let proof: ProofInput;
let chain: ChainReader;
let revealed: { address: string; seq: number; commitment: string; thesis: unknown }[];
let manifestHash: string;

beforeEach(async () => {
  const spec = rain();
  const { bytes, specHash } = await hashQuestionSpec(spec);
  const chainId = await chainIdFromUuid(spec.id);

  const sealed = await sealThesis({
    schema: "praev.thesis.v1",
    questionId: spec.id,
    forecaster: MAKER,
    seq: 1,
    kind: "human",
    probabilityBps: 7000,
    anchorBps: 5000,
    factors: [],
    evidence: [],
    changeMyMind: "",
    note: "DEMO",
    informationCutoff: spec.closesAt - 100,
    agent: null,
    salt: "11".repeat(32),
  });
  revealed = [{ address: MAKER, seq: 1, commitment: sealed.commitment, thesis: sealed.thesis }];

  const observations = [
    { start: spec.observationStart, end: spec.observationStart + 60, value: 12_000 },
    { start: spec.observationStart + 60, end: spec.observationEnd, value: 16_000 },
  ];
  const manifest = await sealManifest({
    schema: "praev.resolution.v1",
    questionId: spec.id,
    specHash,
    mode: "DEMO",
    notice: DEMO_NOTICE,
    source: spec.source,
    evidence: [{ url: spec.source.url, sha256: "cd".repeat(32), bytes: 10, retrievedAt: 5, mime: "application/json" }],
    observations,
    rule: {
      aggregation: spec.aggregation,
      operator: "gt",
      thresholdScaled: spec.thresholdScaled,
      scale: spec.scale,
      missingPolicy: spec.missingPolicy,
      observationStart: spec.observationStart,
      observationEnd: spec.observationEnd,
    },
    result: { outcome: "YES", reason: "suma > umbral", total: 28_000, coveredSeconds: spec.observationEnd - spec.observationStart, windowSeconds: spec.observationEnd - spec.observationStart },
    resolvedAtLedgerTime: spec.resolveAfter + 5,
  });
  manifestHash = manifest.evidenceHash;

  proof = {
    questionId: spec.id,
    specHash,
    chainId,
    specBytesB64: b64(bytes),
    receipts: {
      forecasts: [{ address: MAKER, seq: 1, commitment: sealed.commitment }],
      resolution: { outcome: "YES", evidenceHash: manifest.evidenceHash },
    },
    manifestBytesB64: b64(manifest.bytes),
  };
  chain = {
    getQuestion: async () => ({
      specHash,
      curator: spec.curator,
      resolver: spec.resolver,
      mode: 1,
      closesAt: spec.closesAt,
      observationStart: spec.observationStart,
      observationEnd: spec.observationEnd,
      resolveAfter: spec.resolveAfter,
      resolveBy: spec.resolveBy,
      terminal: 1,
    }),
    getForecast: async () => ({ commitment: sealed.commitment }),
    getResolution: async () => ({ outcome: 1, evidenceHash: manifest.evidenceHash }),
  };
});

const failing = (checks: Awaited<ReturnType<typeof verifyProof>>) => checks.filter((c) => c.status === "fail").map((c) => c.id);

describe("verifyProof", () => {
  it("un ciclo íntegro pasa todas las comprobaciones", async () => {
    const checks = await verifyProof(proof, chain, revealed);
    expect(failing(checks)).toEqual([]);
    expect(allVerified(checks)).toBe(true);
    expect(checks.map((c) => c.id)).toEqual(
      expect.arrayContaining(["spec-hash", "spec-canonical", "spec-schema", "chain-id", "chain-question", "forecasts", "reveal", "resolution-chain", "manifest-hash", "manifest-spec", "rule", "outcome"]),
    );
  });

  it("una spec alterada rompe el hash (y la canonicidad si se reescribe)", async () => {
    const spec = JSON.parse(Buffer.from(proof.specBytesB64, "base64").toString());
    const tampered = new TextEncoder().encode(JSON.stringify({ ...spec, title: `${spec.title} (editada)` }));
    const checks = await verifyProof({ ...proof, specBytesB64: b64(tampered) }, chain);
    expect(failing(checks)).toContain("spec-hash");
  });

  it("si el contrato guarda otro specHash o un tiempo distinto, falla", async () => {
    const original = await chain.getQuestion(proof.chainId);
    expect(failing(await verifyProof(proof, { ...chain, getQuestion: async () => ({ ...original!, specHash: "00".repeat(32) }) }))).toContain("chain-question");
    expect(failing(await verifyProof(proof, { ...chain, getQuestion: async () => ({ ...original!, closesAt: original!.closesAt + 1 }) }))).toContain("chain-question");
    expect(failing(await verifyProof(proof, { ...chain, getQuestion: async () => null }))).toContain("chain-question");
  });

  it("un compromiso distinto en la cadena, o ausente, falla", async () => {
    expect(failing(await verifyProof(proof, { ...chain, getForecast: async () => ({ commitment: "ff".repeat(32) }) }))).toContain("forecasts");
    expect(failing(await verifyProof(proof, { ...chain, getForecast: async () => null }))).toContain("forecasts");
  });

  it("una tesis revelada que no abre su compromiso falla", async () => {
    const forged = [{ ...revealed[0]!, thesis: { ...(revealed[0]!.thesis as object), probabilityBps: 7001 } }];
    expect(failing(await verifyProof(proof, chain, forged))).toContain("reveal");
  });

  it("un manifest alterado no coincide con el evidence_hash on-chain", async () => {
    const manifest = JSON.parse(Buffer.from(proof.manifestBytesB64!, "base64").toString());
    manifest.result.outcome = "NO";
    const checks = await verifyProof({ ...proof, manifestBytesB64: b64(new TextEncoder().encode(JSON.stringify(manifest))) }, chain);
    expect(failing(checks)).toContain("manifest-hash");
  });

  it("un manifest bien hasheado pero con la regla mal calculada se detecta al recalcular", async () => {
    const spec = rain();
    const lying = await sealManifest({
      ...JSON.parse(Buffer.from(proof.manifestBytesB64!, "base64").toString()),
      result: { outcome: "NO", reason: "x", total: 1, coveredSeconds: 120, windowSeconds: 120 },
    });
    const checks = await verifyProof(
      { ...proof, manifestBytesB64: b64(lying.bytes), receipts: { ...proof.receipts, resolution: { outcome: "NO", evidenceHash: lying.evidenceHash } } },
      { ...chain, getResolution: async () => ({ outcome: 0, evidenceHash: lying.evidenceHash }) },
    );
    expect(failing(checks)).toEqual(["rule"]);
    expect(spec.id).toBeTruthy();
  });

  it("si la cadena registró otro resultado que el manifest, falla", async () => {
    const checks = await verifyProof(proof, { ...chain, getResolution: async () => ({ outcome: 0, evidenceHash: manifestHash }) });
    expect(failing(checks)).toEqual(expect.arrayContaining(["resolution-chain", "outcome"]));
  });

  it("sin tesis ni resolución marca `na`, no un fallo", async () => {
    const open = await verifyProof({ ...proof, receipts: { forecasts: [], resolution: null }, manifestBytesB64: null }, chain);
    expect(open.filter((c) => c.status === "na").map((c) => c.id)).toEqual(expect.arrayContaining(["forecasts", "reveal", "resolution"]));
    expect(allVerified(open)).toBe(true);
    expect(bytesToHex(new Uint8Array([1]))).toBe("01");
    expect(await sha256Hex(new Uint8Array())).toHaveLength(64);
  });
});

describe("verifyProof: releer los bytes de la fuente", () => {
  it("con la muestra real del BCRP, el hash coincide y las observaciones salen de esos bytes; si se manipulan, falla", async () => {
    const { readFileSync } = await import("node:fs");
    const nodePath = await import("node:path");
    const { fxDailySpec } = await import("@/domain/questions/templates/fx-daily");
    const { parseBcrp } = await import("@/domain/oracle/adapters/bcrp");
    const { CURATOR, RESOLVER } = await import("../helpers/specs");
    const sample = new Uint8Array(readFileSync(nodePath.resolve(__dirname, "../../fixtures/sources/bcrp/PD04638PD-2026-11-12_2026-11-28.json")));

    const spec = fxDailySpec({ id: "3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c", date: "2026-11-25", threshold: "3.485", country: "PE", mode: "LIVE", curator: CURATOR, resolver: RESOLVER });
    const { bytes, specHash } = await hashQuestionSpec(spec);
    const observations = parseBcrp(sample, { localDate: "2026-11-25", scale: spec.scale, observationStart: spec.observationStart, observationEnd: spec.observationEnd });
    const manifest = await sealManifest({
      schema: "praev.resolution.v1", questionId: spec.id, specHash, mode: "LIVE", notice: null, source: spec.source,
      evidence: [{ url: "https://x", sha256: await sha256Hex(sample), bytes: sample.byteLength, retrievedAt: 5, mime: "application/json" }],
      observations,
      rule: { aggregation: spec.aggregation, operator: "gt", thresholdScaled: spec.thresholdScaled, scale: spec.scale, missingPolicy: spec.missingPolicy, observationStart: spec.observationStart, observationEnd: spec.observationEnd },
      result: { outcome: "YES", reason: "valor > umbral", total: 349_157_142_857_143, coveredSeconds: 86_400, windowSeconds: 86_400 },
      resolvedAtLedgerTime: spec.resolveAfter + 5,
    });
    const liveProof: ProofInput = {
      questionId: spec.id, specHash, chainId: await chainIdFromUuid(spec.id), specBytesB64: b64(bytes),
      receipts: { forecasts: [], resolution: { outcome: "YES", evidenceHash: manifest.evidenceHash } },
      manifestBytesB64: b64(manifest.bytes),
    };
    const liveChain: ChainReader = {
      getQuestion: async () => ({ specHash, curator: spec.curator, resolver: spec.resolver, mode: 0, closesAt: spec.closesAt, observationStart: spec.observationStart, observationEnd: spec.observationEnd, resolveAfter: spec.resolveAfter, resolveBy: spec.resolveBy, terminal: 1 }),
      getForecast: async () => null,
      getResolution: async () => ({ outcome: 1, evidenceHash: manifest.evidenceHash }),
    };

    const good = await verifyProof(liveProof, liveChain, [], [{ bytes: sample }]);
    expect(failing(good)).toEqual([]);
    expect(good.map((c) => c.id)).toEqual(expect.arrayContaining(["evidence-hash", "evidence-observations"]));

    const tampered = new Uint8Array(sample);
    tampered[tampered.length - 20] ^= 1;
    expect(failing(await verifyProof(liveProof, liveChain, [], [{ bytes: tampered }]))).toContain("evidence-hash");

    // Sin bytes descargados no es un fallo: es «no aplica».
    const none = await verifyProof(liveProof, liveChain, [], null);
    expect(none.find((c) => c.id === "evidence")?.status).toBe("na");
    expect(allVerified(none)).toBe(true);
  });
});

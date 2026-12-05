// HU-27: modelo del Radar (puro) y su carga desde Postgres (PGlite).
import { describe, expect, it } from "vitest";

import { hashQuestionSpec } from "@/domain/questions/spec";
import {
  countryName,
  distanceLabel,
  formatPet,
  formatPetShort,
  parseRadarFilters,
  phaseOf,
  countByCategory,
  displayTitle,
  guideTargets,
  radarHref,
  radarSummary,
  type RadarQuestion,
  selectRadar,
  featuredQuestions,
  signalBrief,
  signalLabel,
} from "@/lib/radar";
import { DEPLOYMENT } from "@/lib/stellar/deployment";
import { ensureDeployment } from "@/server/db/deployments";
import { insertQuestion, markQuestionOpen } from "@/server/db/questions";
import { advanceSyncState } from "@/server/db/sync";
import { loadRadar } from "@/server/radar";

import { migratedDb } from "../helpers/pglite";
import { fx, PET, rain } from "../helpers/specs";

const item = (over: Partial<RadarQuestion> & { spec?: RadarQuestion["spec"] } = {}): RadarQuestion => ({
  id: over.spec?.id ?? fx().id,
  spec: fx(),
  status: "OPEN",
  createdTx: null,
  sealedMakers: 0,
  ...over,
});

describe("filtros", () => {
  it("por defecto: todas las modalidades, abiertas, todas las categorías", () => {
    expect(parseRadarFilters({})).toEqual({ mode: "all", state: "open", category: "all" });
  });

  it("ignora valores desconocidos y toma el primero si se repite", () => {
    expect(parseRadarFilters({ modo: "MAINNET", estado: "x", categoria: "__proto__" })).toEqual({
      mode: "all",
      state: "open",
      category: "all",
    });
    expect(parseRadarFilters({ modo: ["DEMO", "LIVE"], categoria: "climate_environment" })).toEqual({
      mode: "DEMO",
      state: "open",
      category: "climate_environment",
    });
  });

  it("radarHref omite los valores por defecto", () => {
    expect(radarHref({ mode: "all", state: "open", category: "all" })).toBe("/");
    expect(radarHref({ mode: "DEMO", state: "all", category: "economy_finance" })).toBe(
      "/?modo=DEMO&estado=all&categoria=economy_finance",
    );
  });
});

describe("fase y orden", () => {
  it("abierta hasta el cierre exacto, luego por resolver; los terminales mandan", () => {
    const q = item();
    expect(phaseOf(q, fx().closesAt - 1)).toBe("open");
    expect(phaseOf(q, fx().closesAt)).toBe("awaiting_resolution");
    expect(phaseOf({ ...q, status: "RESOLVED" }, 0)).toBe("resolved");
    expect(phaseOf({ ...q, status: "CANCELLED" }, 0)).toBe("cancelled");
  });

  it("LIVE antes que DEMO aunque la DEMO cierre antes; luego cierre y relevancia", () => {
    const demo = item({ spec: { ...rain(), closesAt: fx().closesAt - 3600 } });
    const late = item({ spec: { ...fx(), id: "00000000-0000-4000-8000-000000000002", closesAt: fx().closesAt + 60 } });
    const high = item({ spec: { ...fx(), id: "00000000-0000-4000-8000-000000000001", relevance: "high" } });
    const order = selectRadar([demo, late, item(), high], parseRadarFilters({ estado: "all" }), 0).map((q) => q.id);
    expect(order).toEqual([high.id, fx().id, late.id, demo.id]);
  });

  it("filtra por modo, categoría y estado", () => {
    const now = fx().closesAt + 1;
    const all = [item(), item({ spec: rain() }), item({ spec: { ...fx(), id: "00000000-0000-4000-8000-000000000003" }, status: "RESOLVED" })];
    expect(selectRadar(all, parseRadarFilters({ modo: "DEMO", estado: "all" }), now)).toHaveLength(1);
    expect(selectRadar(all, parseRadarFilters({ categoria: "climate_environment", estado: "all" }), now)).toHaveLength(1);
    expect(selectRadar(all, parseRadarFilters({ estado: "resolved" }), now)).toHaveLength(1);
    expect(selectRadar(all, parseRadarFilters({ estado: "closed" }), now)).toHaveLength(2);
    expect(selectRadar(all, parseRadarFilters({}), now)).toHaveLength(0);
  });
});

describe("señal: nunca un consenso inventado", () => {
  it("antes del cierre solo cuenta tesis; sin indexador no dice 0", () => {
    expect(signalLabel(item({ sealedMakers: null }), "open")).toBe("Conteo de pronósticos pendiente del indexador");
    expect(signalLabel(item({ sealedMakers: 0 }), "open")).toBe("Sé el primero en pronosticar");
    expect(signalLabel(item({ sealedMakers: 1 }), "open")).toBe("1 pronóstico sellado · el consenso se revela al cierre");
    expect(signalLabel(item({ sealedMakers: 3 }), "awaiting_resolution")).toBe(
      "3 pronósticos sellados · consenso pendiente de revelado",
    );
  });

  it("ninguna etiqueta contiene un porcentaje", () => {
    for (const sealedMakers of [null, 0, 1, 7]) {
      for (const phase of ["open", "awaiting_resolution", "resolved", "invalid", "cancelled"] as const) {
        expect(signalLabel(item({ sealedMakers }), phase)).not.toMatch(/%|\d+\s*por ciento/);
      }
    }
  });
});

describe("señal breve de la tarjeta móvil", () => {
  it("no inventa números ni porcentajes", () => {
    expect(signalBrief(item({ sealedMakers: null }), "open")).toBe("Conteo pendiente");
    expect(signalBrief(item({ sealedMakers: 0 }), "open")).toBe("Nadie ha pronosticado aún");
    // Una pregunta cerrada no invita a pronosticar.
    expect(signalBrief(item({ sealedMakers: 0 }), "awaiting_resolution")).toBe("Sin pronósticos");
    expect(signalBrief(item({ sealedMakers: 1 }), "open")).toBe("1 pronóstico sellado");
    expect(signalBrief(item({ sealedMakers: 4 }), "awaiting_resolution")).toBe("4 pronósticos sellados");
    expect(signalBrief(item({ sealedMakers: 4 }), "cancelled")).toBe("Cancelada");
    for (const sealedMakers of [null, 0, 1, 7]) {
      expect(signalBrief(item({ sealedMakers }), "open")).not.toMatch(/%/);
    }
  });
});

describe("tiempo hasta el cierre", () => {
  it("elige la unidad por tramos y es simétrico", () => {
    expect(distanceLabel(0, 30)).toBe("menos de 1 min");
    expect(distanceLabel(0, 12 * 60)).toBe("12 min");
    expect(distanceLabel(0, 5 * 3600 + 1800)).toBe("5 h");
    expect(distanceLabel(0, 2 * 86_400 + 3600)).toBe("2 d");
    expect(distanceLabel(2 * 86_400, 0)).toBe("2 d");
  });

  it("fecha corta en hora de Lima", () => {
    expect(formatPetShort(PET("2026-11-30T18:00:00"))).toBe("lun 30 nov, 18:00 PET");
  });
});

describe("resumen de la cabecera", () => {
  it("cuenta solo las abiertas y toma el cierre más próximo", () => {
    const now = fx().closesAt - 100;
    const later = item({ spec: { ...fx(), id: "00000000-0000-4000-8000-000000000009", closesAt: fx().closesAt + 500 } });
    const done = item({ status: "RESOLVED" });
    expect(radarSummary([item(), later, done], now)).toEqual({ open: 2, nextClosesAt: fx().closesAt });
    expect(radarSummary([item(), later], fx().closesAt + 1)).toEqual({ open: 1, nextClosesAt: later.spec.closesAt });
  });

  it("sin abiertas no inventa un cierre", () => {
    expect(radarSummary([], 0)).toEqual({ open: 0, nextClosesAt: null });
    expect(radarSummary([item({ status: "CANCELLED" })], 0)).toEqual({ open: 0, nextClosesAt: null });
  });

  it("cuenta por categoría", () => {
    const counts = countByCategory([item(), item({ spec: rain() }), item({ spec: { ...fx(), id: "00000000-0000-4000-8000-000000000008" } })]);
    expect(counts.get("economy_finance")).toBe(2);
    expect(counts.get("climate_environment")).toBe(1);
    expect(counts.get("health")).toBeUndefined();
  });
});

describe("formato", () => {
  it("cierre en hora de Lima", () => {
    expect(formatPet(PET("2026-12-01T18:00:00"))).toBe("1 dic 2026, 18:00 PET");
  });

  it("nombre del país en español", () => {
    expect(countryName("PE")).toBe("Perú");
    expect(countryName("XX")).toBe("Sin país");
  });
});

describe("loadRadar", () => {
  it("omite borradores, muestra la tx y no inventa el conteo sin indexador", async () => {
    const db = await migratedDb();
    const deploymentId = await ensureDeployment(db, DEPLOYMENT);
    for (const spec of [fx(), rain()]) {
      const { bytes, specHash } = await hashQuestionSpec(spec);
      await insertQuestion(db, { deploymentId, specBytes: bytes, specHash, status: "DRAFT" });
    }
    expect(await loadRadar(db)).toEqual([]);

    await markQuestionOpen(db, fx().id, "ab".repeat(32));
    const before = await loadRadar(db);
    expect(before.map((q) => [q.id, q.createdTx, q.sealedMakers])).toEqual([[fx().id, "ab".repeat(32), null]]);

    await advanceSyncState(db, deploymentId, { cursor: "c1", lastLedger: 10, lastLedgerTime: 1 });
    await db.query(
      `insert into forecasts (question_id, address, seq, commitment, ledger_time, tx_hash, ledger)
       values ($1::uuid, $2, 1, $3, 1, $4, 10), ($1::uuid, $2, 2, $5, 2, $6, 11), ($1::uuid, $7, 1, $3, 3, $8, 12)`,
      [
        fx().id,
        "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
        "11".repeat(32),
        "a1".repeat(32),
        "22".repeat(32),
        "a2".repeat(32),
        "GCJ3KM7QAMN3XOYDIMBRAXSFHFBUPSGVA2KQGDPDX4UP7NY7LDQ36CEK",
        "a3".repeat(32),
      ],
    );
    // Dos makers, uno con dos versiones: cuenta makers, no versiones.
    expect((await loadRadar(db))[0]!.sealedMakers).toBe(2);
  });

  it("sin despliegue registrado devuelve vacío sin escribir", async () => {
    const db = await migratedDb();
    expect(await loadRadar(db)).toEqual([]);
    const [row] = await db.query<{ n: unknown }>(`select count(*) as n from deployments`);
    expect(Number(row!.n)).toBe(0);
  });
});

describe("preguntas que enseña la guía", () => {
  const demo = (id: string, closesAt: number) => item({ spec: { ...fx(), id, mode: "DEMO", closesAt } });
  const live = (id: string, closesAt: number) => item({ spec: { ...fx(), id, mode: "LIVE", closesAt } });
  const now = fx().closesAt - 1000;

  it("recomienda la LIVE abierta que cierra antes, aunque haya DEMO que cierre antes", () => {
    const targets = guideTargets(
      [live("00000000-0000-4000-8000-000000000001", now + 900), demo("00000000-0000-4000-8000-000000000003", now + 10), live("00000000-0000-4000-8000-000000000002", now + 500)],
      now,
    );
    expect(targets.practice).toEqual({ id: "00000000-0000-4000-8000-000000000002" });
  });

  it("con solo LIVE abiertas elige la que cierra antes", () => {
    const targets = guideTargets(
      [live("00000000-0000-4000-8000-000000000001", now + 900), live("00000000-0000-4000-8000-000000000002", now + 100)],
      now,
    );
    expect(targets.practice).toEqual({ id: "00000000-0000-4000-8000-000000000002" });
  });

  it("sin ninguna LIVE abierta cae a la DEMO que cierra antes", () => {
    const targets = guideTargets(
      [demo("00000000-0000-4000-8000-000000000003", now + 900), demo("00000000-0000-4000-8000-000000000002", now + 500)],
      now,
    );
    expect(targets.practice).toEqual({ id: "00000000-0000-4000-8000-000000000002" });
  });

  it("no recomienda sellar en una pregunta ya cerrada", () => {
    expect(guideTargets([demo("00000000-0000-4000-8000-000000000001", now - 5)], now).practice).toBeNull();
  });

  it("para verificar prefiere una resuelta real y, si no, la DEMO más reciente", () => {
    const resolved = (id: string, mode: "LIVE" | "DEMO", closesAt: number) =>
      item({ status: "RESOLVED", spec: { ...fx(), id, mode, closesAt } });
    const both = guideTargets(
      [resolved("00000000-0000-4000-8000-000000000001", "DEMO", now), resolved("00000000-0000-4000-8000-000000000002", "LIVE", now - 500)],
      now,
    );
    expect(both.verify).toEqual({ id: "00000000-0000-4000-8000-000000000002" });
    const onlyDemo = guideTargets(
      [resolved("00000000-0000-4000-8000-000000000001", "DEMO", now - 900), resolved("00000000-0000-4000-8000-000000000003", "DEMO", now - 100)],
      now,
    );
    expect(onlyDemo.verify).toEqual({ id: "00000000-0000-4000-8000-000000000003" });
  });

  it("sin datos devuelve null en ambas", () => {
    expect(guideTargets([], now)).toEqual({ practice: null, verify: null });
  });
});

describe("título para mostrar", () => {
  it("quita los segundos solo cuando son :00 y deja el resto intacto", () => {
    expect(displayTitle("¿Superará 1 mm entre 2 dic, 00:00:00 PET y 3 dic, 00:00:00 PET?")).toBe(
      "¿Superará 1 mm entre 2 dic, 00:00 PET y 3 dic, 00:00 PET?",
    );
    expect(displayTitle("entre 2 dic, 16:31:48 PET y 2 dic, 16:33:48 PET")).toBe("entre 2 dic, 16:31:48 PET y 2 dic, 16:33:48 PET");
    expect(displayTitle("¿El tipo de cambio será mayor que 3,470?")).toBe("¿El tipo de cambio será mayor que 3,470?");
  });
});

describe("resultado en la tarjeta de una pregunta resuelta", () => {
  it("enseña lo que decidió la fuente oficial, no el conteo de pronósticos", () => {
    expect(signalBrief(item({ status: "RESOLVED", outcome: "YES", sealedMakers: 0 }), "resolved")).toBe("Resultado: SÍ");
    expect(signalBrief(item({ status: "RESOLVED", outcome: "NO", sealedMakers: 3 }), "resolved")).toBe("Resultado: NO");
    expect(signalBrief(item({ status: "INVALID", outcome: "INVALID" }), "invalid")).toBe("Invalidada");
  });

  it("sin resultado cargado cae al conteo, y una abierta nunca muestra resultado", () => {
    expect(signalBrief(item({ status: "RESOLVED", outcome: null, sealedMakers: 2 }), "resolved")).toBe("2 pronósticos sellados");
    expect(signalBrief(item({ outcome: "YES", sealedMakers: 2 }), "open")).toBe("2 pronósticos sellados");
  });
});

describe("preguntas destacadas", () => {
  const now = Math.floor(Date.UTC(2026, 11, 4, 12) / 1000);
  const DAY = 86_400;
  const q = (n: number, over: { sub?: string; closesIn?: number; relevance?: "high" | "standard"; mode?: "LIVE" | "DEMO"; status?: RadarQuestion["status"] }) => {
    const spec = {
      ...rain(),
      id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
      mode: over.mode ?? "LIVE",
      relevance: over.relevance ?? "high",
      subcategory: over.sub ?? "metals",
      closesAt: now + (over.closesIn ?? 3 * DAY),
    } as RadarQuestion["spec"];
    return item({ id: spec.id, spec, status: over.status ?? "OPEN" });
  };

  it("solo LIVE abiertas, con más de un día por delante y, fuera de los temas cotidianos, de alta relevancia", () => {
    const all = [
      q(1, { closesIn: 2 * 3600 }), // cierra en horas: no hay tiempo para pronosticar
      q(2, { relevance: "standard" }),
      q(3, { mode: "DEMO" }),
      q(4, { status: "RESOLVED" }),
      q(5, { closesIn: -DAY }), // ya cerró
      q(6, {}),
    ];
    expect(featuredQuestions(all, now).map((x) => x.id.slice(-1))).toEqual(["6"]);
  });

  it("una por tema mientras haya variedad, las más próximas primero, y completa si faltan temas", () => {
    const all = [
      q(1, { sub: "metals", closesIn: 2 * DAY }),
      q(2, { sub: "metals", closesIn: 3 * DAY }),
      q(3, { sub: "credit", closesIn: 4 * DAY }),
      q(4, { sub: "tourism", closesIn: 9 * DAY }),
    ];
    expect(featuredQuestions(all, now).map((x) => x.id.slice(-1))).toEqual(["1", "3", "4"]);
    expect(featuredQuestions(all.slice(0, 2), now).map((x) => x.id.slice(-1))).toEqual(["1", "2"]);
    expect(featuredQuestions(all, now, 2)).toHaveLength(2);
    expect(featuredQuestions([], now)).toEqual([]);
  });

  it("abre con dólar, lluvia y El Niño aunque otra pregunta cierre antes", () => {
    const all = [
      q(1, { sub: "business_confidence", closesIn: 2 * DAY }),
      q(2, { sub: "enso", closesIn: 6 * DAY }),
      q(3, { sub: "precipitation", closesIn: 2 * DAY, relevance: "standard" }),
      q(4, { sub: "precipitation", closesIn: 3 * DAY }),
      q(5, { sub: "fx_daily", closesIn: 5 * DAY, relevance: "standard" }),
      q(6, { sub: "fx_daily", closesIn: 2 * 3600 }),
    ];
    expect(featuredQuestions(all, now).map((x) => x.id.slice(-1))).toEqual(["5", "4", "2"]);
  });
});

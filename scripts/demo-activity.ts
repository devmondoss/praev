/**
 * Siembra actividad DEMO variada para la presentación:
 *   npm run demo:activity [-- --questions 6] [--makers 8] [--dry]
 *
 * Crea preguntas DEMO que cierran en plazos distintos (de 1 semana a 4 meses, en orden aleatorio),
 * crea en el keystore las cuentas técnicas `sim_01…` que falten (fondeadas con Friendbot) y sella
 * con ellas, en testnet y de verdad, de 3 a 7 pronósticos por pregunta con probabilidades y razones
 * variadas. Luego reconcilia para que la app los muestre.
 *
 * Honestidad: solo DEMO. Las tesis llevan «DEMO» en la nota, las preguntas son de la estación de prueba
 * y no cuentan en rankings reales. Las horas son las reales de cada transacción: no se retrocede ninguna.
 * No toca preguntas LIVE.
 */
import { execFileSync } from "node:child_process";
import { randomInt, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";

import { generateSalt, type ThesisPayload } from "@/domain/forecasts/thesis";
import { precipitationSpec } from "@/domain/questions/templates/precipitation";
import { DEPLOYMENT, explorerTxUrl } from "@/lib/stellar/deployment";
import { setBaseline } from "@/server/db/baselines";
import { insertResolutionEvidence } from "@/server/db/resolution";
import { sealForecast } from "@/server/forecasts/seal";
import { createQuestion } from "@/server/questions/create";
import { keystoreForecastChain } from "@/server/stellar/forecast-chain";
import { keystoreQuestionChain } from "@/server/stellar/question-chain";

import { openContext, reconcile, run } from "./lib/context";

const DAY = 86_400;
/** Plazos de cierre posibles, en días. Se barajan y se toman los primeros N. */
const CLOSE_DAYS = [7, 21, 30, 120, 10, 60, 14, 90];
const THRESHOLDS_MM = ["10", "15", "20", "25", "30", "40", "50"];
const FACTORS_UP = [
  "Humedad alta en la sierra de Piura (fixture)",
  "Pronóstico estacional con lluvias sobre lo normal (fixture)",
  "Temperatura del mar por encima del promedio (fixture)",
  "Semana anterior con acumulados altos (fixture)",
];
const FACTORS_DOWN = [
  "Los últimos días fueron secos en la estación (fixture)",
  "Avance de aire seco desde el sur (fixture)",
  "El umbral es alto frente al promedio histórico (fixture)",
];
const CHANGE_MY_MIND = [
  "Un aumento fuerte de la humedad antes del cierre me haría subir.",
  "Dos días seguidos sin nubosidad me harían bajar.",
  "Un cambio en el pronóstico estacional me haría ajustar.",
  "Un acumulado alto en la primera mitad de la ventana me haría subir.",
];

const pick = <T>(items: readonly T[]): T => items[randomInt(items.length)] as T;
function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}
function arg(name: string, fallback: number, min: number, max: number): number {
  const i = process.argv.indexOf(name);
  if (i === -1) return fallback;
  const n = Number(process.argv[i + 1]);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} debe ser un entero entre ${min} y ${max}`);
  return n;
}

function keyAddress(name: string): string | null {
  try {
    return execFileSync("stellar", ["keys", "address", name], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

function ensureMaker(name: string): string {
  const existing = keyAddress(name);
  if (existing) return existing;
  execFileSync("stellar", ["keys", "generate", name, "--network", "testnet", "--fund"], { stdio: "ignore" });
  const created = keyAddress(name);
  if (!created) throw new Error(`no se pudo crear la identidad ${name}`);
  return created;
}

/** Cierra a una hora en punto de Lima (UTC-5), para que el título no lleve segundos raros. */
function alignedClose(now: number, days: number): number {
  const target = now + days * DAY;
  return target - (target % 3600);
}

run(async () => {
  const questionCount = arg("--questions", 6, 1, CLOSE_DAYS.length);
  const makerCount = arg("--makers", 8, 3, 20);
  const dry = process.argv.includes("--dry");
  const names = Array.from({ length: makerCount }, (_, i) => `sim_${String(i + 1).padStart(2, "0")}`);

  const ctx = await openContext();
  try {
    const now = ctx.now();
    const plan = shuffle(CLOSE_DAYS)
      .slice(0, questionCount)
      .map((days) => ({ days, thresholdMm: pick(THRESHOLDS_MM) }));
    console.log("plan:", plan.map((p) => `${p.days} d / ${p.thresholdMm} mm`).join(" · "));
    if (dry) return;

    const makers = names.map((name) => ({ name, address: ensureMaker(name) }));
    console.log(`cuentas técnicas listas: ${makers.length}`);

    for (const item of plan) {
      const closesAt = alignedClose(now, item.days);
      const spec = precipitationSpec({
        id: randomUUID(),
        mode: "DEMO",
        thresholdMm: item.thresholdMm,
        closesAt,
        observationStart: closesAt,
        observationEnd: closesAt + DAY,
        curator: DEPLOYMENT.curator,
        resolver: ctx.resolver,
      });
      const created = await createQuestion(
        {
          db: ctx.db,
          deploymentId: ctx.deploymentId,
          chain: keystoreQuestionChain({ rpcUrl: ctx.env.STELLAR_RPC_URL, keyName: process.env.PRAEV_CURATOR_KEY ?? "curator", curator: DEPLOYMENT.curator }),
          curator: DEPLOYMENT.curator,
          resolver: ctx.resolver,
          now: ctx.now,
        },
        spec,
      );
      await setBaseline(ctx.db, { questionId: spec.id, probabilityBps: 5000, method: "control", sampleSize: 0, fixedAt: ctx.now() });
      await insertResolutionEvidence(ctx.db, {
        questionId: spec.id,
        purpose: "forecast",
        sourceUrl: spec.source.url,
        sourceLabel: "Simulación técnica, no observación oficial",
        retrievedAt: ctx.now(),
        mime: "application/json",
        bytes: new TextEncoder().encode(JSON.stringify({ label: "Simulación técnica, no observación oficial" })),
      });
      writeFileSync(`questions/demo/${spec.id}-rain.json`, `${JSON.stringify(spec)}\n`);
      console.log(`pregunta DEMO a ${item.days} d (${item.thresholdMm} mm): ${explorerTxUrl(created.txHash ?? "")}`);

      // Cada pregunta tiene su propia «opinión de fondo» y cada cuenta se aparta de ella con ruido.
      const lean = randomInt(15, 86) * 100;
      for (const maker of shuffle(makers).slice(0, randomInt(3, Math.min(7, makers.length) + 1))) {
        const probabilityBps = Math.min(9500, Math.max(500, Math.round((lean + randomInt(-2500, 2501)) / 100) * 100));
        const up = probabilityBps >= 5000;
        const thesis: ThesisPayload = {
          schema: "praev.thesis.v1",
          questionId: spec.id,
          forecaster: maker.address,
          seq: 1,
          kind: "human",
          probabilityBps,
          anchorBps: 5000,
          factors: [{ label: pick(up ? FACTORS_UP : FACTORS_DOWN), direction: up ? "up" : "down" }],
          evidence: [],
          changeMyMind: pick(CHANGE_MY_MIND),
          note: "DEMO: tesis de prueba firmada con una cuenta técnica.",
          informationCutoff: ctx.now() - 30,
          agent: null,
          salt: generateSalt(),
        };
        const sealed = await sealForecast(
          { db: ctx.db, chain: keystoreForecastChain({ rpcUrl: ctx.env.STELLAR_RPC_URL, keyName: maker.name, forecaster: maker.address }), now: ctx.now },
          thesis,
        );
        console.log(`  ${maker.name} selló: ${explorerTxUrl(sealed.txHash)}`);
      }
    }

    const report = await reconcile(ctx);
    console.log(JSON.stringify({ indexador: { eventos: report.events, proyectados: report.projected, huérfanos: report.orphans } }));
  } finally {
    await ctx.sql.end();
  }
});

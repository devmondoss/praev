import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Keypair } from "@stellar/stellar-sdk";

import { PickTicket } from "@/components/pick/pick-ticket";
import { PageIntro } from "@/components/ui/page-intro";
import { sealThesis, THESIS_SCHEMA } from "@/domain/forecasts/thesis";
import { type PickTicketInput, pickTicketModel } from "@/lib/pick-ticket";

export const metadata: Metadata = { title: "Muestra del boleto", robots: { index: false } };

/**
 * Banco de diseño del boleto de pick (ADR-035). Solo existe en desarrollo:
 * usa la tesis A del escenario DEMO (02-mvp/03-demo-fixture) con un maker de
 * clave derivada de una semilla fija, sin transacción ni ledger.
 */
const QUESTION = {
  id: "9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b",
  mode: "DEMO",
  title: "DEMO: ¿La lluvia acumulada en la estación de prueba superará 25 mm?",
  category: "climate_environment",
  subcategory: "precipitation",
  country: "PE",
  region: "Piura",
  source: {
    name: "Fixture praev",
    url: "urn:praev:fixture:rain-demo-1",
    dataset: "Simulación técnica",
    stationOrSeries: "demo-station",
  },
  closesAt: Date.parse("2026-12-04T18:00:00-05:00") / 1000,
} satisfies PickTicketInput["question"];

/** Segundo evento para ver el boleto con otra categoría; DEMO porque el umbral es de prueba. */
const FX_QUESTION = {
  id: "3a1f6c2e-7b4d-4e8a-9c10-2d3e4f5a6b7c",
  mode: "DEMO",
  title: "DEMO: ¿El tipo de cambio interbancario venta (S/ por US$) del BCRP del 4 dic 2026 será mayor que 3,500?",
  category: "economy_finance",
  subcategory: "fx_daily",
  country: "PE",
  region: null,
  source: {
    name: "BCRP",
    url: "https://estadisticas.bcrp.gob.pe/estadisticas/series/api/PD04638PD/json",
    dataset: "Series diarias",
    stationOrSeries: "PD04638PD",
  },
  closesAt: Date.parse("2026-12-03T13:00:00-05:00") / 1000,
} satisfies PickTicketInput["question"];

/** Determinista (sal y semilla fijas): se cachea para que la página se prerenderice. */
async function sample() {
  "use cache";
  const forecaster = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 7)).publicKey();
  const { thesis, commitment } = await sealThesis({
    schema: THESIS_SCHEMA,
    questionId: QUESTION.id,
    forecaster,
    seq: 1,
    kind: "human",
    probabilityBps: 7000,
    anchorBps: 5000,
    factors: [{ label: "Pronóstico de lluvias sobre lo normal en la sierra de Piura", direction: "up" }],
    evidence: [],
    changeMyMind: "Que la estación reporte menos de 5 mm en el primer intervalo.",
    note: "",
    informationCutoff: QUESTION.closesAt - 3600,
    agent: null,
    salt: "0".repeat(64),
  });
  const fx = await sealThesis({
    schema: THESIS_SCHEMA,
    questionId: FX_QUESTION.id,
    forecaster,
    seq: 2,
    kind: "agent",
    probabilityBps: 6000,
    anchorBps: 5000,
    factors: [],
    evidence: [],
    changeMyMind: "",
    note: "",
    informationCutoff: FX_QUESTION.closesAt - 3600,
    agent: { model: "muestra", provider: "muestra", promptVersion: "muestra" },
    salt: "1".repeat(64),
  });
  const base = { question: QUESTION, forecaster, seq: 1, kind: "human", commitment, ledger: null, txHash: null } as const;
  return {
    sealed: pickTicketModel({ ...base, revealed: null }),
    revealed: pickTicketModel({ ...base, revealed: thesis }),
    fx: pickTicketModel({ ...base, question: FX_QUESTION, seq: 2, kind: "agent", commitment: fx.commitment, revealed: null }),
  };
}

export default async function PickSamplePage() {
  if (process.env.NODE_ENV === "production") notFound();
  const { sealed, revealed, fx } = await sample();

  return (
    <>
      <PageIntro
        title="Boleto de pick"
        lead="Muestra de diseño con la tesis A del escenario DEMO. No está en la cadena: sin ledger ni transacción."
        status="Solo en desarrollo"
      />
      <section aria-label="Tesis sellada" className="flex flex-col gap-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{"// Sellada, antes del cierre"}</h2>
        <PickTicket ticket={sealed} />
      </section>
      <section aria-label="Tesis revelada" className="flex flex-col gap-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{"// Revelada, después del cierre"}</h2>
        <PickTicket ticket={revealed} />
      </section>
      <section aria-label="Otro evento" className="flex flex-col gap-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{"// Otro evento: tipo de cambio, rival IA"}</h2>
        <PickTicket ticket={fx} />
      </section>
    </>
  );
}

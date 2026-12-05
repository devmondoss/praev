import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, ExternalLink } from "lucide-react";
import { Suspense } from "react";

import { TopicGrid } from "@/components/guide/topic-grid";
import { OnboardingButton } from "@/components/onboarding/onboarding-link";
import { SectionRule } from "@/components/question/stat-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { PageIntro } from "@/components/ui/page-intro";
import { DEPLOYMENT, explorerContractUrl } from "@/lib/stellar/deployment";
import { HERO_STEPS } from "@/lib/welcome";

export const metadata: Metadata = { title: "Guía" };

const STEPS: { id: string; title: string; body: string[] }[] = [
  {
    id: "pregunta",
    title: "Qué se puede preguntar",
    body: [
      "Una pregunta entra si tiene un beneficiario concreto, una consecuencia humana o económica y una decisión que alguien tomaría distinto según la respuesta. Se redacta con una fecha, un umbral y una fuente oficial verificable. Sin fuente verificable no hay pregunta.",
      "La especificación se congela: su SHA-256 queda anclado en Stellar al crearla. Corregirla de forma material crea otra pregunta con otro identificador.",
    ],
  },
  {
    id: "tesis",
    title: "Cómo se sella un pronóstico",
    body: [
      "Quien pronostica escribe su probabilidad, un punto de partida (la probabilidad histórica), hasta tres factores, su evidencia y qué le haría cambiar de opinión. Todo eso se une con una sal aleatoria de 32 bytes y se calcula su SHA-256: ese compromiso es lo único que va a la cadena. El contrato nunca ve la probabilidad.",
      "Solo se puede sellar antes del cierre y solo con la propia wallet: nadie publica por otro. Cada cambio de opinión es una versión nueva; las anteriores se conservan.",
    ],
  },
  {
    id: "revelado",
    title: "Cuándo se revela",
    body: [
      "Hasta el cierre solo se ve cuántos pronósticos hay sellados. El reloj es el de la cadena (el cierre del último ledger indexado), no el del navegador ni el del servidor. Al cerrar se revelan los pronósticos y cualquiera comprueba que cada uno abre su compromiso. El consenso es la mediana de la última versión de cada pronosticador, y la mediana humana se muestra aparte.",
      "Si praev fallara, quien selló su pronóstico conserva un recibo con su sal y puede revelarla por su cuenta.",
    ],
  },
  {
    id: "resolucion",
    title: "Cómo se resuelve",
    body: [
      "Una fuente oficial pactada de antemano resuelve, nunca una fuente predictiva. Se descargan los bytes exactos de la respuesta, se guardan con su hash, se aplica la regla y se construye un manifiesto cuyo SHA-256 se ancla en la cadena junto al resultado. El operador revisa un preview y confirma antes de firmar.",
      "Gana SÍ solo si el valor es estrictamente mayor que el umbral; la igualdad es NO. Un dato faltante nunca se cuenta como NO: si falta, la pregunta espera hasta su plazo y, si sigue sin dato, se invalida y no puntúa. En lluvia, una suma parcial que ya supera el umbral prueba SÍ aunque falten horas.",
    ],
  },
  {
    id: "ancla",
    title: "La probabilidad histórica",
    body: [
      "Antes del cierre se fija una frecuencia histórica calculada con la misma fuente: en tipo de cambio, la fracción de los últimos 250 días hábiles en que el valor subió lo que exige el umbral; en lluvia, la fracción de ventanas iguales del historial de la estación que superaron el umbral. Con menos de 30 casos se muestra un control de 50 % etiquetado. No es un pronóstico: es el punto de partida contra el que se mide cada pronóstico.",
    ],
  },
  {
    id: "perfil",
    title: "El historial de cada pronosticador",
    body: [
      "Se recalcula desde la cadena y los pronósticos revelados; no existe una reputación editable. Brier: error cuadrático medio (menor es mejor). Skill: cuánto mejora frente a la probabilidad histórica en las mismas preguntas. Acierto: con 50 % exacto aparte. Las preguntas invalidadas, canceladas o sin resolver no puntúan, y LIVE y DEMO nunca se mezclan. Con menos de 20 preguntas el perfil es «Provisional» y no hay ranking.",
    ],
  },
  {
    id: "limites",
    title: "Límites que declaramos",
    body: [
      "praev funciona solo en Stellar Testnet y no mueve dinero: no es una casa de apuestas, no custodia fondos ni tiene token propio, y no reemplaza comunicados oficiales.",
      "La resolución es de un operador autorizado: una firma prueba quién resolvió, no que la fuente tenga razón. Las preguntas DEMO usan datos de simulación etiquetados y no cuentan en rankings reales. Las fuentes pueden publicar con retraso, corregir un dato o tener huecos; la política de cada caso está en la regla de la pregunta.",
    ],
  },
];

export default function MethodologyPage() {
  return (
    <>
      <PageIntro title="Guía" />

      <section aria-labelledby="pasos-titulo" className="flex flex-col gap-3">
        <h2 id="pasos-titulo" className="sr-only">
          Cómo funciona en tres pasos
        </h2>
        <ol className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
          {HERO_STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-1 bg-card p-3">
              <span aria-hidden="true" className="font-mono text-xs font-bold text-link">
                {index + 1}
              </span>
              <span className="text-sm font-semibold leading-tight">{step.title}</span>
              <span className="text-xs leading-4 text-muted-foreground">{step.body}</span>
            </li>
          ))}
        </ol>
        <div className="w-fit">
          <OnboardingButton />
        </div>
      </section>

      <section id="fuentes" aria-labelledby="fuentes-titulo" className="flex scroll-mt-20 flex-col gap-3">
        <SectionRule id="fuentes-titulo" title="Temas y quién decide" />
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <TopicGrid />
        </Suspense>
      </section>

      <section aria-labelledby="detalle-titulo" className="flex flex-col gap-3">
        <SectionRule id="detalle-titulo" title="Detalles, si los quieres" />
        <div className="flex flex-col divide-y overflow-hidden rounded-xl border bg-card">
          {STEPS.map((step) => (
            <details key={step.id} id={step.id} className="group scroll-mt-20">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold">
                <span>{step.title}</span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="flex flex-col gap-3 border-t px-4 py-4">
                {step.body.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-6 text-muted-foreground">
                    {paragraph}
                  </p>
                ))}
              </div>
            </details>
          ))}
        </div>
      </section>

      <section id="verificar" aria-labelledby="verificar-titulo" className="flex flex-col gap-3">
        <SectionRule id="verificar-titulo" title="Compruébalo tú" />
        <p className="text-sm leading-6">
          Cada pregunta tiene una página de verificación: tu navegador recalcula los hashes y los compara con el contrato, sin confiar en praev. Contrato oficial:
        </p>
        <p className="break-all font-mono text-[11px] text-muted-foreground">{DEPLOYMENT.contractId}</p>
        <p className="flex flex-wrap gap-x-4 text-sm">
          <a href={explorerContractUrl()} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-link underline underline-offset-4">
            Ver el contrato en el explorador <ExternalLink aria-hidden="true" className="size-3" />
          </a>
          <Link href="/" className="inline-flex min-h-11 items-center text-link underline underline-offset-4">
            Ir a las preguntas
          </Link>
        </p>
      </section>
    </>
  );
}

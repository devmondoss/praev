/** Recorrido de tres pasos de la portada y de la caja «Qué hacer aquí» (01-product/10-onboarding). */
export const WELCOME_STEPS: readonly { title: string; detail: string }[] = [
  { title: "Elige una pregunta abierta", detail: "Mira cuándo cierra y qué dato oficial la decide." },
  { title: "Da tu probabilidad y tus razones", detail: "Un número de 0 a 100 % de que pase el SÍ, y por qué lo crees." },
  { title: "Fírmala con tu wallet", detail: "Queda sellada en Stellar: nadie puede copiarla ni cambiarla. Al cierre se revela y se resuelve." },
];

export type QuestionGuideKind = "open" | "closed" | "resolved" | "void";

/** Qué puede hacer la persona en esta pregunta, según su estado. Texto llano, sin jerga. */
export function questionGuide(kind: QuestionGuideKind, demo: boolean): { heading: string; lines: string[] } {
  const demoLine = demo ? ["Es un ejemplo DEMO: sirve para practicar, no cuenta en rankings reales."] : [];
  switch (kind) {
    case "open":
      return {
        heading: "Qué hacer aquí",
        lines: [
          "1. Mira el punto de partida (Ancla) y los datos en la pestaña Datos.",
          "2. En la pestaña Tesis, pon tu probabilidad de SÍ y tus razones.",
          "3. Firma con tu wallet en Testnet. Queda sellada hasta el cierre.",
          ...demoLine,
        ],
      };
    case "closed":
      return {
        heading: "Esta pregunta ya cerró",
        lines: ["Ya no se pueden sellar tesis. Falta que la fuente oficial publique el dato para resolverla.", ...demoLine],
      };
    case "resolved":
      return {
        heading: "Esta pregunta ya se resolvió",
        lines: [
          "Mira el resultado y las tesis reveladas. En la pestaña Prueba puedes comprobar por ti mismo, en tu navegador, que todo coincide con lo anclado en Stellar.",
          ...demoLine,
        ],
      };
    case "void":
      return {
        heading: "Esta pregunta no se resolvió",
        lines: ["Fue invalidada o cancelada, así que no puntúa a nadie.", ...demoLine],
      };
  }
}

/** Estado de la pregunta → tipo de guía. */
export function questionGuideKind(status: string, open: boolean): QuestionGuideKind {
  if (status === "RESOLVED") return "resolved";
  if (status === "INVALID" || status === "CANCELLED") return "void";
  return open ? "open" : "closed";
}

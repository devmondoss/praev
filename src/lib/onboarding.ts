/**
 * Introducción de la primera visita (01-product/10-onboarding, ADR-036).
 * Contenido y almacén puros: el componente solo los pinta.
 */
export const ONBOARDING_KEY = "praev-onboarding-v1";

export type OnboardingSlide = { id: "radar" | "seal" | "resolve" | "ready"; title: string; body: string };

export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: "radar",
    title: "Anticipa lo que importa",
    body: "El Radar reúne preguntas con fecha de cierre y una fuente oficial. Cada una nace de una decisión que alguien tiene que tomar.",
  },
  {
    id: "seal",
    title: "Sella tu tesis",
    body: "Pronosticas con tus fundamentos. Tu tesis se sella en Stellar antes del cierre: nadie puede copiarla ni cambiarla después.",
  },
  {
    id: "resolve",
    title: "Se resuelve con la fuente",
    body: "Al cierre las tesis se revelan y la pregunta se resuelve con la fuente pactada de antemano. Así se construye un historial verificable.",
  },
  {
    id: "ready",
    title: "Antes de empezar",
    body: "praev no es una casa de apuestas ni reemplaza comunicados oficiales. Las preguntas DEMO son información de prueba. Todo funciona en Stellar Testnet.",
  },
];

type StorageLike = Pick<Storage, "getItem" | "setItem">;

/**
 * Almacén del estado «abierto». Se abre solo en la primera visita (sin marca
 * guardada) o a pedido; cerrarlo guarda la marca. Si el almacenamiento falla
 * (modo privado), recuerda el cierre en memoria durante la sesión.
 */
export function createOnboardingStore(storage: StorageLike | null) {
  let forced = false;
  let dismissedInMemory = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  function seen(): boolean {
    if (dismissedInMemory) return true;
    try {
      return storage?.getItem(ONBOARDING_KEY) === "1";
    } catch {
      return false;
    }
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    isOpen: () => forced || !seen(),
    open() {
      forced = true;
      emit();
    },
    close() {
      forced = false;
      dismissedInMemory = true;
      try {
        storage?.setItem(ONBOARDING_KEY, "1");
      } catch {
        // Sin almacenamiento: vale solo para esta sesión.
      }
      emit();
    },
  };
}

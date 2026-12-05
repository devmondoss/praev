/**
 * Introducción en tres pasos (01-product/10-onboarding, ADR-049). Se abre sola en la primera visita
 * a la portada, se puede saltar y no vuelve; «¿Cómo funciona?» y el «?» la reabren. La explicación
 * vive aquí para que la portada quede solo con las preguntas. Contenido y almacén puros.
 */
export type OnboardingSlide = { id: "predict" | "seal" | "resolve"; title: string; body: string };

export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: "predict",
    title: "Di qué va a pasar",
    body: "¿Subirá el dólar? ¿Lloverá en Piura? Elige una pregunta y marca qué tan probable lo ves.",
  },
  {
    id: "seal",
    title: "Queda sellado antes",
    body: "Tu pronóstico se registra en Stellar. Nadie lo copia ni lo cambia, y se revela cuando la pregunta cierra.",
  },
  {
    id: "resolve",
    title: "Una fuente oficial decide",
    body: "praev no es una casa de apuestas ni reemplaza comunicados oficiales. Las preguntas DEMO son información de prueba. Todo funciona en Stellar Testnet.",
  },
];

export const INTRO_KEY = "praev.intro.v1";

type SeenStorage = Pick<Storage, "getItem" | "setItem">;

/** Acceso al almacenamiento del navegador; `null` si no existe o está bloqueado. */
function browserStorage(): SeenStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Almacén del estado «abierto». Solo recuerda, en el navegador de la persona, que ya la vio. */
export function createOnboardingStore(storage: () => SeenStorage | null = browserStorage) {
  let open = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  const seen = () => {
    try {
      const s = storage();
      return s === null || s.getItem(INTRO_KEY) !== null;
    } catch {
      return true;
    }
  };

  const store = {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    isOpen: () => open,
    open() {
      open = true;
      emit();
    },
    close() {
      open = false;
      try {
        storage()?.setItem(INTRO_KEY, "1");
      } catch {
        // Sin almacenamiento solo se pierde el recuerdo: la introducción sigue cerrando.
      }
      emit();
    },
    /** Sin almacenamiento no se abre sola: mejor eso que repetirla en cada visita. */
    openIfFirstVisit() {
      if (!seen()) store.open();
    },
  };
  return store;
}

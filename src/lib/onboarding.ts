/**
 * Orientación a pedido (01-product/10-onboarding, ADR-043 y ADR-046).
 * Contenido y almacén puros: el componente solo los pinta.
 */
export type OnboardingSlide = { id: "intro"; title: string; body: string };

export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: "intro",
    title: "Explora primero. Pronostica cuando quieras.",
    body: "praev no es una casa de apuestas ni reemplaza comunicados oficiales. Las preguntas DEMO son información de prueba. Todo funciona en Stellar Testnet.",
  },
];

/**
 * Almacén del estado «abierto». La introducción NO se abre sola: tapaba el titular en la primera
 * visita (ADR-046). El aviso «sin apuestas» vive en la franja de la portada y aquí se abre a
 * pedido («Cómo funciona», el «?» de la cabecera).
 */
export function createOnboardingStore() {
  let open = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  return {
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
      emit();
    },
  };
}

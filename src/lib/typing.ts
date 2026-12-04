/**
 * ¿Hay un campo de texto con el foco? Con el teclado del teléfono abierto, la barra inferior fija
 * se come media pantalla (Android) o queda tapada (iOS): mientras se escribe se oculta. Los
 * botones, casillas, deslizadores y demás controles sin teclado no cuentan.
 */
const NO_KEYBOARD = new Set(["button", "checkbox", "radio", "range", "submit", "reset", "file", "image", "color"]);

export type FocusTarget = { tagName?: string; type?: string; isContentEditable?: boolean } | null;

export function isTextEntry(el: FocusTarget): boolean {
  if (!el) return false;
  const tag = el.tagName?.toUpperCase();
  if (tag === "TEXTAREA") return true;
  if (tag === "INPUT") return !NO_KEYBOARD.has((el.type ?? "text").toLowerCase());
  return el.isContentEditable === true;
}

import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { isTextEntry } from "@/lib/typing";

const root = path.resolve(__dirname, "../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

function sources(dir: string): string[] {
  return readdirSync(path.join(root, dir)).flatMap((name) => {
    const rel = path.join(dir, name);
    if (statSync(path.join(root, rel)).isDirectory()) return sources(rel);
    return rel.endsWith(".tsx") ? [rel] : [];
  });
}

describe("isTextEntry (la barra inferior se oculta con el teclado abierto)", () => {
  it("campos con teclado", () => {
    expect(isTextEntry({ tagName: "INPUT", type: "text" })).toBe(true);
    expect(isTextEntry({ tagName: "INPUT" })).toBe(true);
    expect(isTextEntry({ tagName: "input", type: "url" })).toBe(true);
    expect(isTextEntry({ tagName: "TEXTAREA" })).toBe(true);
    expect(isTextEntry({ tagName: "DIV", isContentEditable: true })).toBe(true);
  });

  it("controles sin teclado y ausencia de foco", () => {
    for (const type of ["checkbox", "radio", "range", "button", "submit", "file"]) {
      expect(isTextEntry({ tagName: "INPUT", type })).toBe(false);
    }
    expect(isTextEntry({ tagName: "BUTTON" })).toBe(false);
    expect(isTextEntry({ tagName: "A" })).toBe(false);
    expect(isTextEntry(null)).toBe(false);
  });
});

describe("móvil primero: reglas que no deben volver atrás", () => {
  it("ningún texto de la app mide menos de 11 px (el boleto impreso y el panel local quedan fuera)", () => {
    const offenders = [...sources("src/app"), ...sources("src/components")]
      .filter((file) => !file.endsWith("pick-ticket.tsx") && !file.endsWith("ops-panel.tsx"))
      .filter((file) => /text-\[(?:[0-9]|10)px\]/.test(read(file)));
    expect(offenders).toEqual([]);
  });

  it("los botones miden 44 px en móvil (default, sm e icon)", () => {
    const button = read("src/components/ui/button.tsx");
    expect(button).toMatch(/default:\s*"h-11 /);
    expect(button).toMatch(/\bsm:\s*"h-11 /);
    expect(button).toMatch(/icon:\s*"size-11 /);
  });

  it("la utilidad tap-44 amplía la zona de toque a 44 px", () => {
    const css = read("src/app/globals.css");
    const block = css.slice(css.indexOf(".tap-44::after"));
    expect(block).toMatch(/width:\s*max\(100%,\s*44px\)/);
    expect(block).toMatch(/height:\s*max\(100%,\s*44px\)/);
  });

  it("el «?» del glosario usa la zona de 44 px", () => {
    expect(read("src/components/ui/hint.tsx")).toContain("tap-44");
  });

  it("la barra inferior se oculta mientras se escribe", () => {
    expect(read("src/components/ui/bottom-nav.tsx")).toContain("[html[data-typing=true]_&]:hidden");
    expect(read("src/app/layout.tsx")).toContain("<TypingWatch />");
  });
});

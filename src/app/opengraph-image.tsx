import { ImageResponse } from "next/og";

import { SHARE_DESCRIPTION, TAGLINE } from "@/lib/share";
import { HERO_STEPS, HERO_TITLE } from "@/lib/welcome";

/** Vista previa al compartir un enlace (ADR-048). Solo texto fijo: ninguna cifra ni dato de la base. */
export const alt = `praev · ${TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#191a12";
const PAPER = "#f3f4ee";
const LIME = "#dcf55a";
const MUTED = "#b9bcab";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: INK, color: PAPER }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
          <div style={{ fontSize: 56, color: LIME }}>praev</div>
          <div style={{ fontSize: 28, color: MUTED }}>{TAGLINE}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 64, lineHeight: 1.1 }}>{HERO_TITLE}</div>
          <div style={{ fontSize: 30, lineHeight: 1.4, color: MUTED }}>{SHARE_DESCRIPTION}</div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {HERO_STEPS.map((step, index) => (
            <div key={step.title} style={{ display: "flex", flex: 1, gap: 16, padding: "20px 24px", border: `2px solid ${MUTED}`, borderRadius: 16, fontSize: 28 }}>
              <div style={{ color: LIME }}>{String(index + 1)}</div>
              <div>{step.title}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}

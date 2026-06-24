import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

/**
 * Branded 1200×630 link-sharing card, generated at the edge. Next.js wires this
 * file convention into both the Open Graph and Twitter image metadata, so the
 * preview is a calm, on-palette card rather than a cropped portrait photo.
 */
export const alt = `${SITE.name} — an interactive guide to emergent dynamics`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Espresso/latte design tokens, inlined (Satori cannot read CSS variables). */
const COLOR = {
  cream: "#F7EFE4",
  espresso: "#381F0D",
  espressoInk: "#241308",
  crema: "#7A4A24",
  milk: "#FFFAF5",
  muted: "#6B5341",
} as const;

const cupMark = `
<svg width="220" height="220" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
  <rect width="32" height="32" rx="7" fill="${COLOR.espresso}"/>
  <circle cx="24" cy="16" r="4.4" fill="none" stroke="${COLOR.milk}" stroke-width="2.4"/>
  <circle cx="14.5" cy="16" r="10" fill="${COLOR.milk}"/>
  <circle cx="14.5" cy="16" r="7.6" fill="${COLOR.crema}"/>
  <path d="M14.5 20.6C9 16.6 9.4 12.5 12.2 12.5C13.6 12.5 14.5 13.6 14.5 14.6C14.5 13.6 15.4 12.5 16.8 12.5C19.6 12.5 20 16.6 14.5 20.6Z" fill="${COLOR.milk}"/>
</svg>`;

const cupDataUri = `data:image/svg+xml;base64,${Buffer.from(cupMark).toString("base64")}`;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: COLOR.cream,
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <img src={cupDataUri} width={96} height={96} alt="" />
          <div
            style={{
              fontSize: 30,
              letterSpacing: 6,
              textTransform: "uppercase",
              color: COLOR.crema,
              fontWeight: 700,
            }}
          >
            {SITE.name}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              fontSize: 76,
              lineHeight: 1.05,
              color: COLOR.espressoInk,
              fontWeight: 800,
              maxWidth: 920,
            }}
          >
            The heart in your latte is emergence in a cup.
          </div>
          <div style={{ fontSize: 32, color: COLOR.muted, maxWidth: 900 }}>
            An interactive guide to how simple local rules create complex
            patterns — ending in a real WebGL pour simulator.
          </div>
        </div>
        <div
          style={{
            display: "flex",
            height: 14,
            borderRadius: 999,
            background: COLOR.crema,
            width: "100%",
          }}
        />
      </div>
    ),
    { ...size },
  );
}

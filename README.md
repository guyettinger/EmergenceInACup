# Emergence in a Cup ☕️

An interactive, scroll-driven web app that teaches **emergent dynamics** — how
simple local rules produce complex global patterns — to non-technical "curious
coffee drinkers," using **latte art** as the entry point and ending in a real
**WebGL latte-pour simulator**.

> The heart in your latte is emergence — and nobody draws it.

## Sections

Hero → A Short History → The Micro Level → The Macro Level → The Latte Art
Simulator → Recap. Scroll top-to-bottom for the guided presentation, or use the
persistent jump-to-section nav.

## Stack

- **Next.js 16 (App Router)** · **React 19** · **TypeScript (strict)**
- **Tailwind CSS v4** design tokens (espresso/latte palette)
- **Framer Motion** (`motion`) for scroll-driven, reduced-motion-aware animation
- **Raw-WebGL** GPU fluid simulator (Section 5), a direct port of the
  [PourMyFriends](https://github.com/guyettinger/PourMyFriends) shaders + pipeline
  (the actual `.vert`/`.frag` files live in `shaders/glsl/`)
- Teaching demos: Canvas2D / SVG (clarity over fidelity)

## Develop

```bash
npm install            # if the global npm cache is locked: npm install --cache ./.npm-cache
npm run dev            # http://localhost:3000
npm run lint           # ESLint (flat config)
npm run typecheck      # tsc --noEmit
npm run test           # vitest
npm run build          # next build  (needs network for next/font)
```

CI (`.github/workflows/ci.yml`) runs lint + typecheck + test + build.

## Project conventions

- All app copy traces to the validated research in
  [`content/research/latte-emergence.md`](content/research/latte-emergence.md);
  citations are typed in `content/research/citations.ts`. No unverified claims.
- Code follows `docs/input/typescript-practices.mdc` and
  `docs/input/react-practices.mdc`.
- See [`CLAUDE.md`](CLAUDE.md) for architecture and the design system, and
  [`AGENTS.md`](AGENTS.md) for the Claude Code agent fleet that maintains it.
- See [`RATIONALE.md`](RATIONALE.md) for the design rationale and video script.

## Accessibility & performance

Semantic landmarks, keyboard-navigable nav and simulator controls, WCAG AA
contrast, and full `prefers-reduced-motion` fallbacks. The simulator targets
~60fps, pauses when offscreen, and degrades to a static latte when WebGL is
unavailable.

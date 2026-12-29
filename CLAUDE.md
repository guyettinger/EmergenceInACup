# CLAUDE.md — Emergence in a Cup

Guidance for Claude Code (and humans) working in this repo.

## Project purpose

An interactive, scroll-driven educational web app that teaches **emergent
dynamics** — how simple local rules produce complex global patterns — to
**non-technical "curious coffee drinkers,"** using **latte art** as the familiar
entry point. The payoff is a real, interactive **WebGL/GLSL latte-pour
simulator**. It is also a portfolio submission for an Anthropic engineering
assignment.

**Audience:** zero physics background. A reader should leave able to explain, in
plain words: _simple rules → complex patterns_, _sensitivity to initial
conditions_, _laminar flow_, and _double-diffusive convection_ — and should have
played with the simulator.

## The quality bar (non-negotiable)

> This should be **the best visual presentation of these resources available.**
> If a draft does not clear that bar, **iterate until it does.** The
> `presentation-critic` agent is empowered to say "not good enough" and assign
> fixes to the specialist agents.

Hard requirements: reading comfort (generous type, strong hierarchy, calm
pacing); **accessibility** (keyboard nav, semantic landmarks, WCAG AA contrast,
`prefers-reduced-motion` fallback); the simulator targets **~60fps** and degrades
gracefully (static fallback when WebGL is unavailable).

## Section structure (scroll-driven guided presentation)

1. **Hero** — "the heart in your latte is emergence in a cup."
2. **A Short History** — origins (Italy + Seattle/Schomer, Lupi), microfoam, heart/rosetta/tulip.
3. **The Micro Level** — the "agents": microfoam, crema, density, buoyancy, surface tension → simple local rules.
4. **The Macro Level** — emergence; sensitivity to initial conditions; laminar flow & viscoelastic boundaries; double-diffusive convection.
5. **The Latte Art Simulator** — the real WebGL pour sim (flow rate, pour speed, milk temperature; your hand does the rest).
6. **Recap** — ties simulator behavior back to the named concepts.

## Architecture & directory layout

- **Stack:** Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind
  CSS v4 · `motion` (Framer Motion) for scroll animation · a **raw-WebGL2
  pour engine** for the simulator · shadcn/ui conventions
  (`cn()`, new-york, lucide). Fully static/client; no backend, db, or auth.

```
app/                 App Router (one long scroll page + section anchors), layout, globals.css
  research/          /research page — renders the validated research doc (markdown viewer)
components/
  sections/          Hero, History, Micro, Macro, Simulator, Recap
  demos/             Sections 1–4 teaching micro-demos (SVG / Canvas2D / CSS)
  simulator/         Section 5 WebGL fluid sim (raw-WebGL), controls, fallback
  nav/               persistent jump-to-section nav + scroll progress
  research/          markdown-viewer for the /research page
  ui/                shared primitives (shadcn conventions) — buttons, reveal, citations, demo figure
content/
  research/          latte-emergence.md (VALIDATED) + citations.ts (typed)
  sections/          typed TS content modules (copy + citation refs)
lib/                 utils (cn, canvas/observer helpers), hooks
shaders/             GLSL for the pour engine (raw-string imports)
.claude/agents/      the agent fleet
docs/input/          source material + the TS/React rule files
```

## Design tokens (espresso / latte)

Defined as Tailwind v4 `@theme` tokens in `app/globals.css`. RGB values are
derived directly from the **PourMyFriends** fluid-shader uniforms:

| Token (`--color-…`) | Hex       | Use                          |
| ------------------- | --------- | ---------------------------- |
| `espresso`          | `#381F0D` | deepest brown / near-black   |
| `espresso-ink`      | `#241308` | body text                    |
| `crema`             | `#7A4A24` | primary accent               |
| `crema-deep`        | `#40261A` | crema tint                   |
| `milk`              | `#FFFAF5` | surfaces/cards               |
| `foam`              | `#EBE0D1` | borders/dividers             |
| `cream`             | `#F7EFE4` | page background              |
| `milk-rim`          | `#73471F` | warm rim accent / focus ring |
| `rim-shadow`        | `#594738` | shadow band                  |
| `specular`          | `#FFF7EB` | highlights                   |
| `muted`             | `#6B5341` | muted text (AA on cream)     |

Use as `bg-espresso`, `text-muted`, `border-foam`, etc. Always verify AA contrast.

## Content & research conventions (graded)

- **All app copy must trace to `content/research/latte-emergence.md`.** No
  unverified scientific claim ships. Section copy lives in **typed TS modules**
  under `content/sections/*.ts` and references citation IDs from
  `content/research/citations.ts` — never hardcode prose or citations inline in JSX.
- Teaching analogies (e.g. "laminar flow," "microfoam is weakly elastic") are
  **labelled as analogies** and not presented as cited measurements — see the
  research doc §4 and §6.
- The `research-validator` agent owns `content/research/` and citation quality.

## Code conventions (enforced)

Follow **`docs/input/typescript-practices.mdc`** and
**`docs/input/react-practices.mdc`**. Key points:

- TS **strict**; **`interface` over `type`** for object shapes; **no `any`**
  (ESLint error → use `unknown` + guards); **TSDoc** on exported types/functions/
  props; functions with **>2 params take a single typed object param**.
- React: **named exports** for components (no default exports except Next
  `app/**` pages/layouts, which require them); **no `React.FC`**; pure
  components; import hooks from `"react"`; `useCallback`/`useMemo` only where it
  earns its keep; refs are escape hatches (the simulator is the main legit user).
- **Tailwind:** utility-first with **complete static class names** (never
  string-concatenate classes); inline `style` only for truly dynamic values
  (scroll transforms, simulator readouts); use `cn()` from `@/lib/utils`.
- **Naming:** files kebab-case (`latte-simulator.tsx`); components PascalCase;
  hooks `useX`; constants `SCREAMING_SNAKE_CASE`.

## Scroll-animation approach

`motion` (Framer Motion): `whileInView`/`useScroll` for reveals and pinned
sequences; `IntersectionObserver` for nav active-state and pausing the
simulator. **All motion is gated behind `useReducedMotion()`** — reduced-motion
users get static content, no parallax/auto-play. Animation should feel like an
intentional guided presentation, never gratuitous.

## Simulator architecture

A raw-WebGL2 engine built around a pouring hand. Milk takes up space and pushes
the coffee aside, on a 128×128 flow grid under a surface picture of up to
1024×1024. The path from hand to cup:

- `use-pour-simulator.ts` — React hook: pointer input, offscreen pause, lost
  WebGL context. Mouse/trackpad: click to start, click to stop (holding works
  too). Touch: hold to pour.
- `pour-session.ts` — live pours, "Pour for me", replay and recording, in fixed
  1/60 s steps (`frame-clock.ts`). `steady-hand.ts` smooths mouse and trackpad.
- `stream.ts` — a pure function with every hand rule (foam rising, climb, final
  pull, leaf lines). No WebGL, so it is tested in CI.
- `pour-engine.ts` + `shaders/glsl/*` — moves the liquid and draws the cup.
  `surface-quality.ts` lowers the picture size on slow devices.

The feel was tuned by eye against real pours. The reference is
`docs/superpowers/reference/pour-v6.html`, and Guy's judgment wins. Known,
deliberate differences from it: the final-pull rule, the crema seam, and input
smoothing. Never claim the pattern is pure physics: some details are tuned rules.

**Fallback:** a static SVG latte when WebGL2 or drawing to floating-point
textures is unavailable, or `prefers-reduced-motion` is set. Owned by
`simulator-engineer`.

## Next.js docs

Before writing Next.js code, read the relevant page in
`node_modules/next/dist/docs/`. Those docs match the installed version.

## Run / build / deploy

```bash
npm run dev         # local dev (http://localhost:3000)
npm run lint        # ESLint (flat config)
npm run typecheck   # tsc --noEmit
npm run test        # vitest run
npm run build       # next build (production)
npm run format      # prettier --write .
```

Validate with **lint + typecheck + test + build** after each major step (this is
also the CI gate, `.github/workflows/ci.yml`). Deployed to **Vercel** at
<https://emergence-in-a-cup.vercel.app/> (zero-config Next.js; production =
public URL). Repo is **private**; grant access to **`ehsanik`** per the
assignment.

> Note: in sandboxed shells, `npm install` may need a project-local cache
> (`npm install --cache ./.npm-cache`) and `next build` needs network for
> `next/font/google`.

## Agent fleet

See `AGENTS.md` and `.claude/agents/*`. Specialists: `research-validator`,
`content-writer`, `simulator-engineer`, `teaching-visuals-engineer`,
`motion-designer`, `design-system-guardian`, `accessibility-auditor`,
`presentation-critic` (adversarial reviewer).

# Design Rationale — Emergence in a Cup

> Written deliverable for the assignment. A companion ~5-minute video script lives
> at the bottom. Status: built and deployed at
> <https://emergence-in-a-cup.vercel.app/>; video recording pending.

## Why this theme & approach (Theme 1: Exploration & Understanding)

Emergent dynamics — simple local rules producing complex global patterns — is one
of the most important ideas in science and one of the hardest to feel from text.
People bounce off it because it's taught abstractly. The bet here: teach it
through something millions of people already love and have physically held — **latte
art** — and end on a **real fluid simulator** the learner drives themselves. The
familiar object carries the abstract idea.

## What makes it non-obvious

- **Latte art is genuinely emergent, and there's real peer-reviewed science behind
  it** (Princeton/Stone lab, _Nature Communications_ 2017; _J. Fluid Mech._ 2020 on
  double-diffusive convection). The connection isn't a cute metaphor — pour
  velocity is a literal control parameter for whether a cup mixes or layers.
- **Two-track fidelity strategy.** The Section 5 simulator is a real GPU
  Navier–Stokes fluid solver (max fidelity, the "wow"). The teaching demos in
  Sections 3–4 deliberately use the _simplest_ technique that makes each idea
  obvious (Canvas2D particles for self-organization; a chaotic double-gyre flow for
  sensitivity to initial conditions). Clarity beats realism where the goal is
  comprehension.

## Key design decisions & tradeoffs

| Decision                                                                                                                                                     | Why                                                                                                                                                                   | Tradeoff                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| **Direct raw-WebGL port** of the PourMyFriends sim (actual `.vert`/`.frag` files, dual-res sim/dye, MacCormack, milk+crema dye, cup mask, latte-art display) | Faithfulness to the real fidelity target beats an in-spirit rewrite; the imperative multi-pass pipeline (feedback-loop handling, scratch buffers) ports cleanly as-is | More code than a wrapper; WebGL2 preferred with WebGL1 half-float fallback |
| **Framer Motion** for scroll reveals                                                                                                                         | Declarative `whileInView`, first-class reduced-motion                                                                                                                 | A client dependency; gated behind `useReducedMotion`                       |
| **Typed content modules + citations.ts**                                                                                                                     | Every claim traces to a verified source at compile time                                                                                                               | More plumbing than inline copy — worth it for trust                        |
| **Graceful static fallback**                                                                                                                                 | The page must read beautifully with no WebGL / reduced motion                                                                                                         | A second rendering path to maintain                                        |
| **Research validation as a graded first step**                                                                                                               | Caught a corrupted Princeton URL and a mis-attributed viscoelasticity claim in the seed                                                                               | Time spent before any feature code                                         |

## What I'd change / extend next

- Mixed-resolution fluid (high-res dye, low-res velocity) + a dye/foam channel for
  sharper rosetta edges and crema sheen closer to PourMyFriends.
- A "layered latte" mode in the simulator that demonstrates the critical pour
  velocity directly (mix vs. stratify), tying Section 4 science to Section 5 play.
- Save/share a pour; a guided "make a heart" tutorial overlay.
- Finish History/Recap polish and add a pour-sound layer.

## AI-development transparency

This was built with Claude Code under active human direction: I set the theme and
quality bar, approved the architecture and library choices, validated the science,
and reviewed the live build in-browser (the simulator's WebGL setup was debugged
from a real console error → fix). Claude Code transcripts are captured and submitted
alongside this repo; the judgment calls are visible throughout, not a blind
generate.

## Approximate time spent

- Research validation + plan: ~0.75h
- Scaffold + tooling + Claude Code fleet: ~1h
- First vertical slice (hero, micro, macro, simulator, nav, demos): ~2h
- In-browser verification + fixes: ~0.5h

---

## ~5-minute video script (outline)

1. **(0:00–0:30) Hook.** Show the hero. "The heart in your latte is emergence — and
   nobody draws it." State the promise: leave able to explain emergence, through
   coffee.
2. **(0:30–1:15) Why this is hard / why coffee.** Emergence is abstract; latte art
   is a thing you've held. Two-track plan: teach simply, pay off with a real sim.
3. **(1:15–2:15) Micro → Macro.** Scroll the buoyancy demo (same rule per particle →
   a foam layer). Then the sensitivity demo (two near-identical pours diverge).
   Name the concepts as the cards appear.
4. **(2:15–2:45) The science is real.** Princeton double-diffusive convection;
   show the corrected citation and the layered-latte illustration. Note the
   research-validation step caught a broken source.
5. **(2:45–3:45) The payoff.** Drive the WebGL simulator live — pour, change height/
   speed/temp, watch patterns emerge; show the graceful fallback.
6. **(3:45–4:30) Architecture & decisions.** raw-WebGL/Framer Motion, typed-content +
   citations, accessibility (reduced-motion, keyboard), the agent fleet.
7. **(4:30–5:00) Extensions + AI transparency.** What I'd build next; how human
   direction shaped the build; transcripts included.

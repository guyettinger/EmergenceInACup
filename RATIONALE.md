# Design Rationale — Emergence in a Cup

> This is the written deliverable for the assignment. A companion ~5-minute video
> walkthrough accompanies it (recorded; included in the repo at
> `public/videos/emergence-in-a-cup.mp4`), and its script outline is at the bottom.
> Status: built and live at <https://emergence-in-a-cup.vercel.app/>.

## Why this theme and approach (Theme 1: Exploration & Understanding)

The heart in a latte is a real example of one of science's biggest ideas:
**emergence** — how simple rules, repeated over and over, add up to complex
patterns. It's a powerful idea, but a hard one to _feel_, because it's almost
always taught with abstract words.

So I started from something millions of people have already held in their hands:
**latte art**. The familiar object carries the abstract idea. The page walks you
from the small-scale "rules" (foam, density, heat) up to the big-picture patterns,
and then hands you a **real, playable fluid simulator** so you can pour your own
cup and watch the patterns appear. You learn it by doing it.

## What makes it interesting and non-obvious

- **Latte art is genuinely emergent, and there's real peer-reviewed science behind
  it.** This isn't a cute metaphor. Researchers at Princeton (Stone lab) published
  on it in _Nature Communications_ (2017) and _Journal of Fluid Mechanics_ (2020).
  The key finding: how fast you pour is what decides whether the cup blends into one
  color or settles into clean layers. The same physical idea — two liquids of
  different temperature and density meeting and stacking up — is called
  double-diffusive convection.
- **Two different levels of fidelity, on purpose.** The big simulator at the end is
  a real simulation of moving liquid, the same kind of math used for smoke and water
  in films and games, with a few details tuned by eye to match a real pour. That's the "wow." But the small
  teaching demos earlier in the page deliberately use the _simplest_ method that
  makes each idea click — for example, simple moving dots to show how order appears
  on its own, and a swirling test flow to show how two nearly identical pours drift
  apart. When the goal is understanding, clarity beats realism.

## Key design decisions and tradeoffs

| Decision                                                | Why                                                                                      | Tradeoff                                                   |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Faithfully port a real fluid simulator (PourMyFriends)** rather than write a simplified one | A real simulation is far more convincing than something that only looks the part         | More code than a shortcut, but it behaves like real fluid |
| **Later, replace that port with an engine built around the pouring hand** | In the port, milk took up no space and the hand's speed was ignored, so it never felt like pouring | Some details, like when the foam rises, are rules tuned by eye |
| **Run the physics coarse and the coloring fine**        | Keeps it fast _and_ detailed, and it works on older graphics hardware too                | Two moving parts to keep in sync                          |
| **Framer Motion for scroll animations**                 | Animations play as you scroll a section into view, and turn off for people who prefer less motion | One extra library to depend on                            |
| **Keep all the writing in typed content files with a citations list** | Every claim is tied to a checked source, automatically                                   | More setup than just typing text into the page            |
| **A clean static fallback**                             | The page still reads beautifully when animations or the simulator can't run              | A second version of the visuals to maintain               |
| **Check the science first, before any code**            | This caught a broken Princeton link and a wrongly-attributed claim in the source notes   | Time spent up front, before anything was visible          |

## What I'd change or add next

- Sharper, prettier pour patterns — more detail in the color and a glossier crema
  (the brown foam on top) to get closer to the original simulator.
- A "layered latte" mode in the simulator that lets you find the exact pour speed
  where the cup flips from blending to forming layers — connecting the science
  earlier on the page directly to the thing you're playing with.
- Let people save and share a pour, plus a guided "make a heart" tutorial.
- Finish polishing the History and Recap sections, and add a pouring sound.

## How AI was used in development

I built this with Claude Code, under active human direction. I set the topic and
the quality bar, approved the architecture and the tools, checked the science
myself, and reviewed the live site in the browser — for example, the simulator's
graphics setup was debugged from a real error in the browser console and then
fixed. The Claude Code transcripts are included with this repo, so the judgment
calls are visible throughout. This wasn't a blind "generate and ship."

## Approximate time spent

- Checking the science + planning: ~0.75h
- Project setup, tooling, and Claude Code agents: ~1h
- First working version (hero, micro, macro, simulator, navigation, demos): ~2h
- Testing in the browser + fixes: ~0.5h

---

## ~5-minute video script (outline)

1. **(0:00–0:30) Hook.** Show the hero. "The heart in your latte is emergence —
   and almost nobody realizes it." State the promise: you'll leave able to explain
   emergence, through coffee.
2. **(0:30–1:15) Why this is hard, and why coffee.** Emergence is abstract; latte
   art is something you've physically held. Lay out the plan: teach it simply, then
   pay it off with a real simulator.
3. **(1:15–2:15) Small scale to big scale.** Scroll through the foam demo (the same
   rule on each particle adds up to a foam layer). Then the sensitivity demo (two
   nearly identical pours end up looking different). Name each concept as its card
   appears.
4. **(2:15–2:45) The science is real.** Show the Princeton work on layering, the
   corrected citation, and the layered-latte illustration. Mention that checking
   the science up front caught a broken source.
5. **(2:45–3:45) The payoff.** Pour in the real simulator live — change the flow,
   speed, and milk temperature, and watch patterns form. Show the clean fallback
   version too.
6. **(3:45–4:30) Architecture and decisions.** The fluid simulator, the
   animation choices, keeping all claims tied to sources, and accessibility
   (reduced motion, keyboard support), plus the team of Claude Code agents.
7. **(4:30–5:00) What's next + AI transparency.** What I'd build with more time,
   how human direction shaped the build, and the included transcripts.

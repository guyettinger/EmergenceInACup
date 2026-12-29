# A latte simulator that feels like pouring

Status: approved by Guy on 2026-12-27.

## Why

Guy has poured thousands of real rosettas, and the simulator on the site has never felt right to him. Two causes in the current code:

- **Milk has no volume.** The stream recolors the surface instead of adding liquid, so holding still barely does anything. White covered 0.27% of the cup after 0.3 s and still 0.27% after 4 s.
- **The hand is mostly ignored.** Milk only flows when the pointer moves, and hand speed is thrown away.

A throwaway prototype fixed both. On 2026-12-27, after six versions, Guy said "the settings feel right now". This design rebuilds that prototype properly inside the site and adds a way to check that later changes keep the feel.

## What a pour should feel like

Guy's description, which every decision here serves:

1. Milk goes in, and at some point the foam visibly starts to rise on the crema.
2. He lets go of his wrist, and the weight of the pitcher swings side to side like a pendulum.
3. The swings start large and get smaller as the pour moves up the cup.
4. At a thin line, he moves quickly down through the center and finishes. The jug is usually almost empty by then, so it pours less hard.

He swings by hand, with a mouse, trackpad or finger. The simulator does not swing for him.

## Goals

- Pouring on the site feels the same as version 6 of the prototype (v6), judged by Guy.
- The same recorded pour gives the same cup every time on the same device.
- A change that harms the feel is noticed before it ships.
- About 60 frames a second on a recent laptop, and usable on a recent phone.

## Non-goals

- Full 3D fluid, or physically exact foam.
- Changing the pour height in the middle of a pour.
- Automatic swinging, scores or coaching.
- New patterns, such as a tulip, as a tested target. People can still pour what they like.
- Polishing the cup. Guy chose to ship v6's look first and polish the rim, highlights and coffee color afterwards, as separate work.
- Polishing v6's known rough spots (listed below). Match it first, then improve it.

## What would make this a failure

- It scores well on the checks but feels wrong to Guy. His judgment overrules the numbers.
- The site claims something is physics when it is a rule tuned to look right.

## Approaches

1. **Replace the engine with the prototype's, rebuilt properly. Chosen by Guy.** Surest way to keep the approved feel. The site stops running the PourMyFriends code, and phones still need testing.
2. **Move the new behavior into the current engine.** Keeps the PourMyFriends code and glossy look. The old and new flow rules work against each other, so the feel would have to be tuned again and might not come back.
3. **Offer both, with a switch.** Loses nothing, but leaves two engines to maintain and lets visitors land on the one that feels wrong.

## Reference: v6

The source of truth for behavior and numbers is the prototype file, saved at
`~/.claude/projects/-Users-guyettinger-Projects-EmergenceInACup/pour-spike/index.html`.
The first build step copies it, unchanged and labelled as a reference, to
`docs/superpowers/reference/pour-v6.html`. It is never served on the public site.

Guy approved these defaults. Lengths are in cup radii and times in seconds. Names are v6's own.

| Group          | Values                                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------- |
| Stream         | `flow .2`, `push 14`, `hand .35`, `src .02`                                                                          |
| Liquid         | `drag 1.2`, `reach .35`                                                                                              |
| Foam rising    | `bloom .25`                                                                                                          |
| Climb          | `calm .5`, `jug .35`, `round 1`                                                                                      |
| Pull and heart | `ease .5`, `draw 1.6`, `split 1.3`, `cleft 0`, `above .2`, `cutW .03`, `dry .2`                                      |
| Leaf lines     | `shade .9`, `edge 3`, `core .5`, `cut .35`, `soft .2`, `hv0 .3`, `hv1 1`, `hv2 1.4`, `hv3 2.4`, `lag .03`, `fade .5` |

### How it behaves

- **Fixed steps.** The simulation moves in steps of 1/60 s, whatever the screen's refresh rate. When one screen frame covers several steps, the hand position is spread evenly across them, so hand speed stays true on slower screens. v6 doesn't do this. At a steady 60 frames a second the two behave the same.
- **Volume.** While the pointer is down, milk is added under the stream and pushes everything outward, even when the hand is still. Motion fades with distance from the stream over `reach`.
- **Current.** The stream's own momentum and the hand's movement drive a 128 × 128 flow grid. The surface picture is 1024 × 1024.
- **Filling.** The cup fills as milk goes in. Below about a quarter full, milk sinks and only lightens the crema. Around `bloom`, foam starts to show. A full cup stops the pour.
- **Climb.** The current starts strong, which wraps the first leaves around the cup, and calms as the hand moves up. Holding still near the top stops the downward push, so a round pool forms.
- **Pull.** It starts when the hand has climbed at least 0.25 and then drops below its highest point. At first the stream lays no milk and drags coffee into the pool, which splits the heart. Then it lays a thin line that tapers, whatever the hand speed.
- **Leaf lines.** Thin tan lines are drawn inside the leaves. They are a separate layer, so they never cut a hole in the foam.

Foam rising, the calming climb, the pull and the leaf lines are rules tuned by eye. The rest is simulated flow.

### How it looks

The cup, coffee and milk are drawn exactly as in v6, including its flat rim and its own colors. Guy chose this over keeping the current site's cup. It also keeps the blind comparison fair, because the two cups look the same.

### Known rough spots in v6

An unsteady hand can leave an extra lobe on the heart. Skipping the pause at the top gives a ragged tip instead of a heart. Wing tips tangle a little, and there is an uneven patch where the first swing begins. The rebuild may keep all of these.

## What visitors see

The section's layout stays: the cup on the left, controls on the right, "Pour for me", "Reset cup" and "Reset controls to defaults".

```
+-----------------------------+  Flow rate         ---o---
|                             |  Pour speed        ----o--
|            cup              |  Milk temperature  ---o---
|                             |  > Fine-tune
|                             |     Leaf lines, Heart split
+-----------------------------+
  Foam is on the surface         [Pour for me] [Reset cup]
  [=======-------] cup fullness  [Replay my pour]
```

- **On load**, "Pour for me" plays v6's scripted rosetta once the section is on screen. Pressing the cup during or after it empties the cup and starts the visitor's own pour.
- **Status line and fullness bar**: "Ready", "Filling", "Foam is rising", "Foam is on the surface", "Cup is full". Screen readers hear the status changes. They are how a visitor learns when to start swinging.
- **"Replay my pour"** plays back the visitor's last pour. It is disabled until there is one.
- **Sliders apply during playback.** "Pour for me" and "Replay my pour" use the sliders as they are now, so visitors can change one setting and watch the same hand make a different cup. The pour lab uses the values saved with each pour instead, so checks can be repeated.
- **Hint on the cup**: "Press and hold to pour", replacing "Drag on the cup to pour".
- **Reduced motion, or no support**: the existing still image. The simulator now needs WebGL2 and the ability to draw to floating-point textures.
- **Off screen or in a hidden tab**: the simulation pauses. A visitor's own pour ends. "Pour for me" and a replay wait and carry on when the cup is back on screen, because many visitors will scroll past during the ten-second demo.

### Sliders

The names stay in the article's words. Defaults equal v6.

| Slider           | v6 value it changes        | Range       | Default |
| ---------------- | -------------------------- | ----------- | ------- |
| Flow rate        | `flow`                     | .1 to .3    | .2      |
| Pour speed       | `push`                     | 0 to 30     | 14      |
| Milk temperature | `drag`, higher when cooler | 50 to 70 °C | 60 °C   |
| Leaf lines       | `shade`                    | 0 to 2      | .9      |
| Heart split      | `split`                    | 0 to 3      | 1.3     |

- Temperature runs from `drag` 2.4 at 50 °C, through 1.2 at 60 °C, to .6 at 70 °C. It is a teaching analogy, as it is today, and stays labelled that way in the code.
- Flow rate is narrower than v6's slider (.05 to .5). Outside .1 to .3, the scripted pour barely raises any foam or fills the cup before its final pull. At .1 it still makes a weak pattern, which is what too little milk does.
- **Pour height goes away.** Cup fullness now decides when milk sinks and when it floats.
- **Pour angle goes away.** v6 has no tilt, and adding one would change the approved feel.
- **Swirl, Edge definition, Foam and Milk shine go away.** They belong to the old engine.

## The site's words

The simulator text says the pattern emerges "from the physics, not from a script". That would no longer be fully true. Proposed replacements in `content/sections/index.ts`:

> **Simulator:** The liquid here is simulated. Milk takes up space, pushes the coffee aside, and folds each leaf around the last one. You choose the flow, the speed and the milk temperature, and your hand does the rest. A few details, like when the foam rises and how the heart splits, are rules tuned by eye to match a real pour.

> **Recap, last sentence of the first paragraph:** In the simulator you only moved the milk; the leaves took shape as it flowed.

`research-validator` checks both, including which citations still apply. `README.md`, `RATIONALE.md`, `CLAUDE.md` and the simulator agent's instructions are updated wherever they describe the old engine. `RATIONALE.md` keeps the original decision to port PourMyFriends and adds why it was replaced.

## How the code is split

- **Hand to stream**: a pure TypeScript function that takes the hand position, whether it is pouring, and the previous state, and returns the next state and the stream settings for one step. All the climb, pull and heart rules live here. It has no WebGL, so it can be tested in CI.
- **Engine**: owns WebGL. It takes stream settings, moves the liquid and draws the cup.
- **Recorder and player**: a pour is a list of hand positions, one per step, plus the slider values. Visitor replay, "Pour for me" and the tests all use this one format.
- **React hook and controls**: pointer input, visibility, sliders and status. They hold no simulation rules.

Shaders stay in `shaders/glsl/`. The old engine, its shaders, its mapping code and its tests are deleted in the same pull request. There is no switch to bring them back; git history has them.

## Keeping the feel: the test

### 1. Automatic, on every pull request

CI has no graphics card, so it checks the hand-to-stream rules only. Recorded pours go through the new function and through v6's original logic, and the stream settings must match at every step to within rounding.

### 2. Measured, on a developer's machine

A pour lab page, available in development only, replays the recorded pours in the new engine and in v6 on the same machine, and reports:

| Check                                           | Passes when                    |
| ----------------------------------------------- | ------------------------------ |
| Same pour twice in the new engine               | Identical pictures             |
| White area after holding still for 3, 5 and 9 s | Within 5% of v6's value        |
| When foam first shows                           | Within 0.1 s of v6             |
| Flow speed at .1, .2, .4, .6 and .8 from stream | Within 5% of v6's value        |
| Leaf count and spacing down the cup             | Same count, spacing within 5%  |
| Stem width near the end                         | Within 2 pixels of v6, on 1024 |

These numbers are for the rebuild. When a later version is meant to change the feel and Guy prefers it, that version becomes the new reference.

The set starts with v6's scripted rosetta, the same pour with hand wobble added, and still holds. The lab can save a pour to a file, and Guy adds three to five of his own, including one he is not happy with.

### 3. By hand, with Guy deciding

The lab shows two unlabelled cups, one the reference and one the new version, in random order. Guy pours in both, picks the one that feels more real or says he can't tell, and only then sees which was which. The rebuild passes if, over ten rounds, he does not pick v6 more than seven times. Whatever the count, he can still say no.

## Phones and slow devices

Phones have not been tried at all, so this is the biggest unknown. The build tests a real phone as soon as the engine draws, before any polish. If it is too slow, the surface picture drops from 1024 to 768 and then 512, chosen from measured frame time during "Pour for me". The target is 60 frames a second, and the minimum is a steady 30 on Guy's phone. The flow grid and rules never change, so the drop should cost only sharpness; the phone test checks that. If 512 can't hold 30, stop and bring it back to Guy.

## Done when

- The CI checks and the lab's measured checks pass.
- Guy passes the rebuild in the blind comparison.
- Guy has poured on his own phone and accepts it.
- `accessibility-auditor` finds no problems in the new controls and status line.
- The site's words and the project docs match the new engine.

## Left to the builder

File and function names, how state is stored, the lab's look, how the lab loads v6, how leaves are counted, and the order of work, apart from testing a phone early.

## Changes made while building

- **Mouse and trackpad:** click to start and stop, with smoothing. Holding still works. The cup's hint says which to do on each device.
- **Final pull:** it needs a move further down than sideways, and each press starts fresh. v6 could mistake a tilted swing for the pull and stop the milk.
- **Crema:** the seam on the left is blended away.
- **Site words:** Guy approved longer text with steps for pouring a rosetta, in `content/sections/index.ts`.
- **Published before** the pour lab and the blind comparison were built, at Guy's request.

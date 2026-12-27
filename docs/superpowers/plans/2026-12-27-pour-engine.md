# Pour Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the latte simulator's engine with a proper rebuild of prototype v6, so pouring on the site feels the way Guy approved, and add checks that keep it that way.

**Architecture:** Every rule about the hand (climb, pull, heart) lives in one pure function, `stepStream`, which turns a hand position into a `StreamCommand`. A WebGL2 engine carries out commands and draws. A `PourSession` sits between them and handles live pours, playback, pausing and recording, without touching WebGL or React. A development-only lab page compares the new engine with v6.

**Tech Stack:** Next.js 16, React 19, TypeScript strict, WebGL2, GLSL ES 3.00, Tailwind v4, Vitest 5. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-27-pour-engine-design.md`

## Global Constraints

- v6 is the source of truth for behavior and numbers: `docs/superpowers/reference/pour-v6.html` (created in Task 1). Port its math unchanged. Do not tidy a formula or "fix" a rough spot.
- v6's approved defaults are the `P={...}` object in that file and the table in the spec.
- Steps are 1/60 s. Flow grid 128 × 128. Surface 1024 × 1024, dropping only to 768, then 512.
- Coordinates: cup radius 1, center (0, 0), y up. The canvas spans ±1.06.
- `docs/input/typescript-practices.mdc` and `docs/input/react-practices.mdc` apply: `interface` over `type` for objects, no `any`, TSDoc on exports, one object argument when a function needs more than two, named exports, kebab-case files.
- Site copy is quoted exactly from the spec and lives in `content/sections/index.ts`.
- Before writing Next.js code, read the matching page in `node_modules/next/dist/docs/`.
- Verify with `npm run lint`, `npm run typecheck`, `npm run test`, then `npm run build`, one after another. Typecheck and build must not run at the same time.
- Commit only the files a task names. `docs/input/*` and `docs/submission-email.md` hold Guy's own unfinished edits: never stage, commit or change them. Use `git commit -- <paths>`.
- Commit subjects are plain sentences, as in `git log`. End each message with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
- Do not push or open a pull request until Guy says so.

## Review Focus

1. **A second finger lands mid-pour.** The first finger keeps pouring; the second is ignored. (Task 5)
2. **The phone interrupts a touch (call, notification, system gesture).** The pour ends; milk does not keep flowing. (Task 5)
3. **The browser takes the graphics context away and gives it back.** The cup restarts with "Pour for me" instead of staying blank. (Task 5)
4. **Someone leaves the page open with a half-poured cup.** After 10 s without pouring, stepping stops, so it costs no battery and the recording stops growing. A later replay still matches. (Task 3)
5. **A phone capped at 30 frames a second by low-power mode.** Dropping the picture size doesn't help, so it goes back up instead of staying blurry. (Task 6)

## File Structure

| File                                             | Responsibility                                               |
| ------------------------------------------------ | ------------------------------------------------------------ |
| `docs/superpowers/reference/pour-v6.html`        | v6, unchanged                                                |
| `components/simulator/stream.ts`                 | Hand to stream rules, defaults, status                       |
| `components/simulator/pour-recording.ts`         | Recording format, parsing, scripted rosetta                  |
| `components/simulator/fixtures/pours/*.json`     | Recorded pours used by CI and the lab                        |
| `components/simulator/testing/v6-reference.ts`   | Runs v6's own logic in Node for tests                        |
| `components/simulator/frame-clock.ts`            | Screen frames to fixed steps                                 |
| `components/simulator/pour-session.ts`           | Live, playback, pause, recording                             |
| `components/simulator/pour-engine.ts`            | WebGL2: move and draw the liquid                             |
| `components/simulator/surface-quality.ts`        | Picks 1024, 768 or 512                                       |
| `components/simulator/types.ts`                  | Slider settings and specs (rewritten)                        |
| `components/simulator/use-pour-simulator.ts`     | React hook: pointer, visibility, context loss                |
| `components/simulator/pour-status.tsx`           | Status line and fullness bar                                 |
| `components/pour-lab/*`, `app/pour-lab/page.tsx` | Development-only lab                                         |
| `shaders/glsl/*`                                 | v6's seven passes plus shared `common.frag` and `noise.frag` |

Deleted in Task 5: `fluid-engine.ts`, `use-fluid-simulator.ts`, `pour-mapping.ts`, `pour-mapping.test.ts`, and every old shader.

---

### Task 1: Hand-to-stream rules that match v6

**Files:**

- Create: `docs/superpowers/reference/pour-v6.html`, `components/simulator/stream.ts`, `components/simulator/testing/v6-reference.ts`
- Modify: `.prettierignore`
- Test: `components/simulator/stream.test.ts`

**Interfaces:**

- Produces, in `stream.ts`:

```ts
export const STEP_SECONDS = 1 / 60;
export type Point = readonly [number, number];
export interface HandInput {
  x: number;
  y: number;
  down: boolean;
}
/** v6's `P`, same names and meanings: flow, push, drag, ... fade. */
export interface StreamParams {
  /* 28 numbers */
}
export const DEFAULT_STREAM_PARAMS: Readonly<StreamParams>;
export interface StreamState {
  readonly fill: number; /* plus v6's other per-pour variables */
}
export interface SurfaceMove {
  at: Point;
  wakeFrom: Point;
}
export interface StreamCommand {
  at: Point; // v6 at0  (uA)
  wakeFrom: Point; // tail    (uB)
  wakePull: number; // uC
  flow: number; // Q       (uQ)
  sourceRadius: number; // src     (uS)
  reach: number; // uL
  drag: number; // uK in the force pass
  force: Point; // F       (uF)
  forceRadius: number; // uW in the force pass
  moves: SurfaceMove[]; // one per dye pass, 1 to 8
  lineAmount: number; // core    (uM)
  lineSide: Point; // side    (uN)
  lineWidth: number; // src * P.core (uW in the dye pass)
  lighten: number; // uT
}
export function createStreamState(): StreamState;
export function stepStream(args: {
  state: StreamState;
  hand: HandInput;
  params: StreamParams;
}): { state: StreamState; command: StreamCommand };
export type PourStatus =
  | "Ready"
  | "Filling"
  | "Foam is rising"
  | "Foam is on the surface"
  | "Cup is full";
export function pourStatus(fill: number, bloom: number): PourStatus;
```

- Produces, in `testing/v6-reference.ts`:

```ts
export interface V6Step {
  fill: number;
  force: Record<string, number | number[]>;
  dye: Record<string, number | number[]>[];
}
/** Runs v6's own step() with WebGL stubbed out. */
export function runV6(
  hands: HandInput[],
  params?: Partial<StreamParams>,
): V6Step[];
/** v6's `two()` script. */
export function v6Script(): HandInput[];
```

- [ ] **Step 1: Copy v6 in, unchanged**

```bash
mkdir -p docs/superpowers/reference
cp ~/.claude/projects/-Users-guyettinger-Projects-EmergenceInACup/pour-spike/index.html docs/superpowers/reference/pour-v6.html
```

Add `docs/superpowers/reference` to `.prettierignore`. Check that `cmp` finds no difference between the two files.

- [ ] **Step 2: Write the v6 test helper**

Read the HTML from `process.cwd()` and cut out v6's own source. This extraction has been tried and works:

```ts
const cut = (from: string, to: string) => {
  const i = html.indexOf(from);
  const j = html.indexOf(to, i);
  if (i < 0 || j < 0) throw new Error(`v6 marker missing: ${from}`);
  return html.slice(i, j);
};
const source =
  cut("const P={", "const c=document") +
  "const DT=1/60,HALF=1.06,DN=1024;const V={swap(){}},R=V,D=V,dv=0;" +
  "const run=(name,out,textures,uniforms)=>log.push({name,uniforms});" +
  cut("let fill=0", "function empty") +
  cut("const ss=", "const draw=") +
  cut("const two=", "function white") +
  "return {P,step,two,fill:()=>fill};";
const v6 = new Function("log", source)(log);
```

A fresh `new Function` call per run gives fresh state, so `empty()` isn't needed. v6 names the button `d` (0 or 1); convert to and from `down`.

- [ ] **Step 3: Write the failing tests**

```ts
const pours = {
  scripted: v6Script(),
  wobbly: v6Script().map((h, i) => ({
    ...h,
    x: h.x + 0.02 * Math.sin(i * 0.31),
    y: h.y + 0.015 * Math.sin(i * 0.47),
  })),
  hold: Array.from({ length: 540 }, () => ({ x: 0, y: -0.2, down: true })),
  twoPresses: [
    ...v6Script().slice(0, 200),
    ...Array.from({ length: 60 }, () => ({ x: 0.3, y: 0, down: false })),
    ...v6Script().slice(200),
  ],
  outsideCup: Array.from({ length: 300 }, (_, i) => ({
    x: 1.5 * Math.sin(i / 9),
    y: 1.2,
    down: true,
  })),
  overfull: Array.from({ length: 1200 }, () => ({ x: 0, y: 0, down: true })),
};

it.each(Object.entries(pours))(
  "matches v6 at every step: %s",
  (_name, hands) => {
    // For every step: fill, each force uniform, the number of dye passes and each
    // dye uniform equal v6's, toBeCloseTo(…, 9), using the names in StreamCommand.
  },
);
it.each([
  { flow: 0.1 },
  { flow: 0.3 },
  { push: 0 },
  { push: 30 },
  { drag: 2.4 },
  { split: 0 },
  { split: 3 },
])("matches v6 with %o", (params) => {
  /* same comparison, scripted pour */
});
it("does not change the state it is given", () => {
  /* deep-freeze state, step, no throw */
});
it("names the status", () => {
  expect(pourStatus(0, 0.25)).toBe("Ready");
  expect(pourStatus(0.1, 0.25)).toBe("Filling");
  expect(pourStatus(0.25, 0.25)).toBe("Foam is rising");
  expect(pourStatus(0.5, 0.25)).toBe("Foam is on the surface");
  expect(pourStatus(1, 0.25)).toBe("Cup is full");
});
```

Write the comparison as one shared helper, `expectSameAsV6(hands, params)`.

- [ ] **Step 4: Run and see it fail**

Run: `npx vitest run components/simulator/stream.test.ts`
Expected: FAIL, `stream` has no exports.

- [ ] **Step 5: Implement `stream.ts`**

Port the body of v6's `step(i)` down to its first `run(...)` call, plus the uniform values it passes. Give v6's short names readable ones and keep its comments' meaning. `pourStatus` uses v6's cutoffs of `bloom ± .05`.

- [ ] **Step 6: Run and see it pass**

Run: `npx vitest run components/simulator/stream.test.ts`
Expected: PASS. If a value differs, `stream.ts` is wrong, not the tolerance.

- [ ] **Step 7: Commit** as `Add v6's pouring rules as a tested pure function`

---

### Task 2: Recorded pours and the scripted rosetta

**Files:**

- Create: `components/simulator/pour-recording.ts`, `components/simulator/fixtures/pours/scripted.json`, `components/simulator/fixtures/pours/wobbly.json`
- Modify: `components/simulator/stream.test.ts`
- Test: `components/simulator/pour-recording.test.ts`

**Interfaces:**

- Consumes: `HandInput`, `StreamParams`, `v6Script`, `expectSameAsV6`.
- Produces:

```ts
export interface PourRecording {
  version: 1;
  name: string;
  params: StreamParams;
  hands: HandInput[];
}
export function scriptedRosetta(): HandInput[];
export function parseRecording(json: string): PourRecording; // throws Error("This file isn't a saved pour.")
export function serializeRecording(recording: PourRecording): string;
```

- [ ] **Step 1: Write the failing tests**

```ts
it("plays v6's scripted rosetta", () => {
  // same length as v6Script(); x and y toBeCloseTo(…, 12); same `down`
});
it("round-trips a recording", () => {
  /* parse(serialize(r)) toEqual r */
});
it.each([
  "",
  "{}",
  "[]",
  '{"version":2}',
  '{"version":1,"name":"a","params":{},"hands":[{"x":"1"}]}',
])("rejects %s", (text) =>
  expect(() => parseRecording(text)).toThrow("This file isn't a saved pour."),
);
it.each(fixtures)("fixture parses and matches v6: %s", (file) => {
  // every *.json in fixtures/pours, found with readdirSync, through expectSameAsV6
});
```

- [ ] **Step 2: Run and see it fail.** Run: `npx vitest run components/simulator/pour-recording.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `scriptedRosetta` is v6's `two()` with its default options written as named constants. Parsing requires every `StreamParams` key and finite numbers.
- [ ] **Step 4: Generate the two fixtures** from `scriptedRosetta()` and Task 1's wobble formula, with `DEFAULT_STREAM_PARAMS`. In `stream.test.ts`, replace the inline `scripted` and `wobbly` pours with the fixtures.
- [ ] **Step 5: Run and see it pass.** Run: `npx vitest run components/simulator`. Expected: PASS.
- [ ] **Step 6: Commit** as `Add a format for recorded pours`

---

### Task 3: Fixed steps and the pour session

**Files:**

- Create: `components/simulator/frame-clock.ts`, `components/simulator/pour-session.ts`
- Test: `components/simulator/frame-clock.test.ts`, `components/simulator/pour-session.test.ts`

**Interfaces:**

- Consumes: Tasks 1 and 2.
- Produces:

```ts
// frame-clock.ts
export interface FrameClock {
  /** Steps due at `now` (ms), with the hand spread evenly across them. */
  advance(now: number, hand: HandInput): HandInput[];
  /** Forget elapsed time, e.g. after a pause. */
  restart(): void;
}
export function createFrameClock(): FrameClock;

// pour-session.ts
/** The part of the engine a session needs. */
export interface PourSurface {
  empty(): void;
  step(command: StreamCommand): void;
  draw(shade: number): void;
}
export interface PourSnapshot {
  status: PourStatus;
  fill: number;
  mode: "live" | "demo" | "replay";
  canReplay: boolean;
}
export interface PourSession {
  press(x: number, y: number): void;
  move(x: number, y: number): void;
  release(): void;
  playDemo(): void;
  replay(): void;
  reset(): void;
  setVisible(visible: boolean): void;
  /** Swap in a new surface (quality change). Keeps the pour going. */
  setSurface(surface: PourSurface): void;
  frame(now: number): PourSnapshot;
  recording(name: string): PourRecording | null;
}
export function createPourSession(args: {
  surface: PourSurface;
  getParams: () => StreamParams;
}): PourSession;
```

- [ ] **Step 1: Write the failing clock tests**

```ts
it(
  "gives one step per frame at 60 Hz, 60 steps a second at 144 Hz, and 2 per frame at 30 Hz",
);
it("spreads the hand across two steps", () => {
  // at 30 Hz, from x=0 to x=.2, both down: steps at x=.1 and x=.2
});
it("does not sweep in from where the hand was before the press", () => {
  // up at x=-.5, then down at x=.3: every step is at x=.3
});
it("runs at most 3 steps after a long gap");
it("gives no steps on the first frame or the first after restart()");
```

- [ ] **Step 2: Write the failing session tests**, using a fake `PourSurface` that records calls, and frames fed 1000/60 ms apart

```ts
it("pours while held still"); // commands have flow > 0 after foam rises, with no move() calls
it("pressing during the demo empties the cup and starts a live pour");
it("pressing after the demo has finished empties the cup too");
it("pressing again after a live pour continues the same cup");
it("a second press during a press does nothing");
it("replay sends the same commands as the live pour"); // toEqual, including a release and second press
it("replay uses current params"); // change getParams' push between the two: force differs
it("hiding ends a live pour"); // after setVisible(false) then true: down is false until press()
it("hiding pauses the demo and it carries on"); // same total commands as an uninterrupted demo
it("does nothing while hidden"); // frame() makes no step or draw calls
it("stops stepping after 10 s without pouring, and starts again on press");
it("a replay across a long idle gap still matches the live pour");
it("canReplay is false until a live pour, and false after reset()");
it("recording() is null before any live pour");
```

- [ ] **Step 3: Run and see them fail.** Run: `npx vitest run components/simulator`. Expected: the new tests FAIL.
- [ ] **Step 4: Implement both.** The clock caps a backlog at .05 s, like v6. A press outside the cup is allowed: `stepStream` pulls it to the edge, as v6 does. Playback feeds recorded hands one per step and does not use the clock's spreading. The idle limit is 600 steps in a row with `down` false; skipped steps are not recorded, which is what keeps a replay identical.
- [ ] **Step 5: Run and see them pass.** Same command. Expected: PASS.
- [ ] **Step 6: Commit** as `Add fixed time steps and the pour session`

---

### Task 4: The WebGL2 engine

**Files:**

- Create: `components/simulator/pour-engine.ts`, `shaders/glsl/{common,noise,fill-cup,stream-force,flow-divergence,flow-pressure,flow-project,surface-move,draw-cup}.frag`, `shaders/glsl/fullscreen.vert`
- Modify: `shaders/glsl/index.ts` (add the new exports; the old ones go in Task 5)
- Test: `components/simulator/pour-engine.test.ts`

**Interfaces:**

- Consumes: `StreamCommand`, `PourSurface`.
- Produces:

```ts
export const SURFACE_SIZES = [1024, 768, 512] as const;
export type SurfaceSize = (typeof SURFACE_SIZES)[number];
export interface PourEngine extends PourSurface {
  readonly surfaceSize: SurfaceSize;
  /** Changes sharpness, keeping what is in the cup. */
  resize(size: SurfaceSize): void;
  /** RGBA floats: r = milk, g = crema, b = leaf line. */
  readSurface(): Float32Array;
  /** RGBA floats, 128 x 128: r, g = velocity. */
  readFlow(): Float32Array;
  destroy(): void;
}
export function supportsPourEngine(): boolean;
export function createPourEngine(args: {
  canvas: HTMLCanvasElement;
  surfaceSize?: SurfaceSize;
}): PourEngine;
```

- [ ] **Step 1: Write the failing tests** (CI has no GPU, so these cover what can go wrong without one)

```ts
it("reports no support when WebGL2 is missing"); // getContext returns null: false
it("reports no support without EXT_color_buffer_float"); // fake context: false
it("throws a clear error when created without support");
it.each(shaderNames)("%s declares no version line of its own"); // common.frag supplies it first
```

- [ ] **Step 2: Run and see them fail.** Run: `npx vitest run components/simulator/pour-engine.test.ts`. Expected: FAIL.
- [ ] **Step 3: Move v6's shaders into files.** Each fragment program is `common.frag` + (`noise.frag` where v6 uses it) + its own file. The math stays as written. v6's `DN` becomes a uniform `uSurfaceSize`; `HALF` and `VN` become constants in `common.frag`. The edge test's `/1024.` stays 1024, since it is a distance across the cup and must not change with sharpness.

  | v6 pass | File                   |
  | ------- | ---------------------- |
  | `init`  | `fill-cup.frag`        |
  | `force` | `stream-force.frag`    |
  | `div`   | `flow-divergence.frag` |
  | `jac`   | `flow-pressure.frag`   |
  | `grad`  | `flow-project.frag`    |
  | `dye`   | `surface-move.frag`    |
  | `show`  | `draw-cup.frag`        |

- [ ] **Step 4: Implement the engine.** Same textures, formats, pass order and 40 pressure rounds as v6. `draw(shade)` passes v6's `edge`, `cut` and `soft` from `DEFAULT_STREAM_PARAMS`. `resize` copies the surface with a linear `blitFramebuffer` and sets the canvas size to match. `destroy` deletes GL objects but must not force context loss, because React's development mode mounts twice on the same canvas.
- [ ] **Step 5: Run and see them pass**, then `npm run lint` and `npm run typecheck`. Expected: PASS.
- [ ] **Step 6: Commit** as `Add the new WebGL2 pour engine`

---

### Task 5: Put it on the page and remove the old engine

**Files:**

- Create: `components/simulator/use-pour-simulator.ts`, `components/simulator/pour-status.tsx`
- Rewrite: `components/simulator/types.ts`
- Modify: `components/simulator/{latte-simulator,simulator-controls}.tsx`, `shaders/glsl/index.ts`, the comment in `next.config.ts`
- Delete: `components/simulator/{fluid-engine.ts,use-fluid-simulator.ts,pour-mapping.ts,pour-mapping.test.ts}`, all old shaders
- Test: `components/simulator/types.test.ts`, `components/simulator/latte-simulator.test.tsx`

**Interfaces:**

- Consumes: Tasks 1 to 4.
- Produces:

```ts
// types.ts (ControlSpec stays as it is)
export interface PourSettings {
  flowRate: number;
  pourSpeed: number;
  milkTemperature: number;
  leafLines: number;
  heartSplit: number;
}
export const DEFAULT_POUR_SETTINGS: PourSettings; // .2, 14, 60, .9, 1.3
export const POUR_SPECS: ControlSpec<keyof PourSettings>[]; // flowRate, pourSpeed, milkTemperature
export const FINE_TUNE_SPECS: ControlSpec<keyof PourSettings>[]; // leafLines, heartSplit
export function toStreamParams(settings: PourSettings): StreamParams;

// use-pour-simulator.ts
export function usePourSimulator(args: {
  settings: PourSettings;
  enabled: boolean;
}): {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  fullnessRef: React.RefObject<HTMLDivElement | null>;
  supported: boolean;
  status: PourStatus;
  canReplay: boolean;
  pourDemo: () => void;
  replay: () => void;
  reset: () => void;
};
```

| Control          | Min | Max | Step | Hint                                                           |
| ---------------- | --- | --- | ---- | -------------------------------------------------------------- |
| Flow rate        | .1  | .3  | .01  | How much milk pours at once                                    |
| Pour speed       | 0   | 30  | .5   | How hard the stream pushes the coffee around                   |
| Milk temperature | 50  | 70  | 1    | Cooler milk is thicker and settles fast; warmer milk is looser |
| Leaf lines       | 0   | 2   | .05  | How strongly the tan lines show inside the leaves              |
| Heart split      | 0   | 3   | .1   | How deep the final pull cuts into the heart                    |

- [ ] **Step 1: Write the failing settings tests**

```ts
it("defaults equal v6", () =>
  expect(toStreamParams(DEFAULT_POUR_SETTINGS)).toEqual(DEFAULT_STREAM_PARAMS));
it.each([
  [50, 2.4],
  [60, 1.2],
  [70, 0.6],
])("%i °C gives drag %f"); // 1.2 * 2 ** ((60 - t) / 10)
it("keeps values inside the slider ranges"); // flowRate 9 gives flow .3
```

- [ ] **Step 2: Write the failing component tests.** Mock `./pour-engine` with a fake engine; stub `IntersectionObserver`, `matchMedia` and `requestAnimationFrame`, and drive frames by hand.

```ts
it("shows the still latte when WebGL2 is missing");
it("shows the still latte when reduced motion is on");
it("shows 'Press and hold to pour' and the status in a role=status region");
it("disables 'Replay my pour' until the visitor has poured");
it("ignores a second finger"); // pointerdown id 1, then id 2 and pointermove id 2: hand stays with id 1
it("ends the pour on pointercancel");
it("restarts with the demo after the graphics context comes back"); // webglcontextlost is preventDefault-ed; webglcontextrestored makes a new engine
it(
  "lists the three main sliders, with Leaf lines and Heart split under Fine-tune",
);
```

- [ ] **Step 3: Run and see them fail.** Run: `npx vitest run components/simulator`. Expected: the new tests FAIL.
- [ ] **Step 4: Implement.**
  - The hook owns one `PourSession` and one animation loop. Settings go through a ref read by `getParams`, so moving a slider doesn't restart anything.
  - React state changes only when `status` or `canReplay` changes. The bar's width is written straight to `fullnessRef` each frame.
  - Visibility is on screen (`observeVisibility`, threshold .05) **and** `document.visibilityState === "visible"`.
  - The demo starts the first time the cup is on screen.
  - Layout follows the spec's sketch: status and bar under the cup; "Pour for me", "Reset cup" and "Replay my pour" as buttons. The bar is `aria-hidden`, because the status line already says it. "Reset controls to defaults" stays.
  - The canvas label becomes "Latte cup. Press and hold to pour milk, or use Pour for me."
- [ ] **Step 5: Delete the old engine and shaders.** Run: `git grep -nE "fluid-engine|use-fluid-simulator|pour-mapping|macCormack|vorticity" -- app components lib shaders`. Expected: no output.
- [ ] **Step 6: Run all four checks** in order: lint, typecheck, test, build. Expected: all pass.
- [ ] **Step 7: Look at it in Chrome.** Run `npm run dev`, scroll to the simulator and check: the demo pours a rosetta like v6's; holding still pours; replay repeats a hand pour; scrolling away mid-demo and back carries on; the console has no errors; `canvas.getContext("webgl2").getExtension("WEBGL_lose_context")` `loseContext()` then `restoreContext()` restarts the demo.
- [ ] **Step 8: Commit** as `Replace the simulator engine with the one that feels like pouring`

---

### Task 6: Sharpness that adapts, and Guy's phone

This is a stop point. Nothing after it starts until Guy has poured on his phone.

**Files:**

- Create: `components/simulator/surface-quality.ts`
- Modify: `components/simulator/use-pour-simulator.ts`
- Test: `components/simulator/surface-quality.test.ts`

**Interfaces:**

- Consumes: `SurfaceSize`, `SURFACE_SIZES`, `PourEngine.resize`.
- Produces:

```ts
export interface SurfaceQuality {
  /** Feed one demo frame's length in ms. Returns a new size when it should change. */
  sample(frameMs: number): SurfaceSize | null;
}
export function createSurfaceQuality(): SurfaceQuality;
```

- [ ] **Step 1: Write the failing tests**

```ts
it("stays at 1024 at 16.7 ms a frame");
it("drops to 768, then 512, while frames stay slow and each drop helps"); // 45, 30, 21 ms
it("ignores single slow frames"); // 3 of 60 frames at 100 ms
it("goes back up when a drop does not help"); // 33.3 ms at both sizes: 768, then 1024, then no more changes
it("never goes below 512");
```

- [ ] **Step 2: Run and see them fail.** Run: `npx vitest run components/simulator/surface-quality.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Take the median of each 60 frames. Over 20 ms means drop one size. If the next median isn't at least 10% faster, go back up and stop. The hook samples only while the demo is playing, so sharpness never changes during a visitor's pour.
- [ ] **Step 4: Run and see them pass**, then lint, typecheck and build. Expected: PASS.
- [ ] **Step 5: Commit** as `Lower the simulator's sharpness on slow devices`
- [ ] **Step 6: Put it on Guy's phone.** Ask Guy first, because this opens the site to his home network. Run `npm run build && npx next start -H 0.0.0.0 -p 3100`, and give him the `http://<computer's address>:3100/#simulator` link. Add `?fps` support in the hook only if he can't judge smoothness by eye.
- [ ] **Step 7: Ask Guy** whether it holds a steady pace and whether it feels the same as on the laptop. If it can't hold 30 frames a second at 512, **stop** and bring it back to him, as the spec says. Stop the server afterwards.

---

### Task 7: The pour lab's measured checks

**Files:**

- Create: `app/pour-lab/page.tsx`, `components/pour-lab/pour-lab.tsx`, `components/pour-lab/reference-cup.tsx`, `components/pour-lab/measure.ts`, `components/pour-lab/run-checks.ts`
- Test: `components/pour-lab/measure.test.ts`

**Interfaces:**

- Consumes: `createPourEngine`, `stepStream`, `parseRecording`, `serializeRecording`, the fixtures.
- Produces:

```ts
// measure.ts: pure functions over pixels and floats
export interface Band {
  center: number;
  width: number;
} // cup radii
export function whiteArea(surface: Float32Array, size: number): number; // % of cup with r > .5
export function flowSpeeds(args: {
  flow: Float32Array;
  at: Point;
  params: StreamParams;
}): number[]; // at .1 .2 .4 .6 .8
export function findLeaves(picture: ImageData, x: number): Band[]; // white bands down column x
export function stemWidth(picture: ImageData, y: number): number; // px, white run through x = 0

// run-checks.ts
export interface CheckResult {
  name: string;
  reference: string;
  actual: string;
  passed: boolean;
}
export function runChecks(args: {
  reference: V6Window;
  canvas: HTMLCanvasElement;
  pours: PourRecording[];
}): Promise<CheckResult[]>;
```

- [ ] **Step 1: Write the failing `measure` tests** on small hand-made images

```ts
it("measures white area"); // a surface whose left half is 1: 50 ± 1
it("finds three bands with their centers and widths");
it("measures a 9 px stem as 9, and 0 when there is none");
it("ignores the rim"); // a white ring at r > .9 gives no bands
```

- [ ] **Step 2: Run and see them fail.** Run: `npx vitest run components/pour-lab`. Expected: FAIL.
- [ ] **Step 3: Implement `measure.ts`.** `whiteArea` and `flowSpeeds` repeat v6's `white()` and `speeds()`. White in a picture means brightness over 204 of 255, inside r < .9.
- [ ] **Step 4: Build the page.** The server component calls `notFound()` when `process.env.NODE_ENV === "production"`, before reading anything. Otherwise it reads `pour-v6.html` and passes it down. `ReferenceCup` shows it in an `<iframe srcDoc>` with a style added that hides `aside` and fills the frame with the canvas, and hands back `contentWindow.spike`.
- [ ] **Step 5: Implement `runChecks`.** Both cups are stepped by hand (`spike.hold("test")` stops v6's loop). Set `shade` to 0 in both while measuring leaves and stem, so tan lines don't split a band.

  | Check                          | How                                               | Passes when                   |
  | ------------------------------ | ------------------------------------------------- | ----------------------------- |
  | Same pour twice                | Compare every pixel of two runs in the new engine | No difference                 |
  | White area after holding       | Hold at (0, -.2) for 3, 5 and 9 s                 | Within 5% of v6               |
  | Foam first shows               | First step of that hold with white area over .05% | Within 6 steps of v6          |
  | Flow speed                     | `flowSpeeds` 5 s into the scripted pour           | Each within 5% of v6          |
  | Leaves, each recorded pour     | `findLeaves` at x = -.25 and x = .25              | Same count, spacing within 5% |
  | Stem width, each recorded pour | `stemWidth` at y = -.65, -.7 and -.75             | Each within 2 px of v6        |

  Also report the largest pixel difference from v6, for information. The math is the same, so expect close to 0.

- [ ] **Step 6: Build the lab screen**: a "Run checks" button and results table, both cups side by side, and "Save this pour" (downloads `serializeRecording`) under the new cup.
- [ ] **Step 7: Run the checks in Chrome** at `http://localhost:3000/pour-lab`. Expected: every row passes. For a failure, compare shader by shader against v6; don't change limits.
- [ ] **Step 8: Check it is not public.** Run `npm run build && npx next start -p 3101`, then `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3101/pour-lab`. Expected: `404`.
- [ ] **Step 9: Run lint, typecheck and test, then commit** as `Add a pour lab that checks the engine against v6`

---

### Task 8: Guy's pours and the blind comparison

**Files:**

- Create: `components/pour-lab/blind-comparison.tsx`, `components/pour-lab/blind-rounds.ts`, `components/simulator/fixtures/pours/guy-*.json`
- Modify: `components/pour-lab/pour-lab.tsx`
- Test: `components/pour-lab/blind-rounds.test.ts`

**Interfaces:**

- Produces:

```ts
export type Choice = "left" | "right" | "cannot-tell";
export interface BlindRound {
  referenceSide: "left" | "right";
  choice: Choice | null;
}
export function createRounds(random: () => number): BlindRound[]; // 10
export function scoreRounds(rounds: BlindRound[]): {
  pickedReference: number;
  pickedNew: number;
  cannotTell: number;
  passed: boolean | null;
};
```

- [ ] **Step 1: Write the failing tests**

```ts
it("makes ten rounds with the side chosen by the random source");
it("passes when v6 is picked 7 times, fails at 8");
it("counts 'can't tell' for neither side");
it("has no verdict until all ten rounds are answered"); // passed is null
```

- [ ] **Step 2: Run and see them fail.** Run: `npx vitest run components/pour-lab/blind-rounds.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**, then build the screen. Two cups of equal size, labelled only "Left" and "Right", with "Left feels more real", "Right feels more real", "Can't tell" and "Empty both cups". The answer to each round is shown after he picks. Both cups use the same cursor, background and default settings, and neither shows a status line.
- [ ] **Step 4: Run and see them pass.** Commit as `Add a blind comparison to the pour lab`.
- [ ] **Step 5: Ask Guy to record three to five pours** in the lab, including one he isn't happy with. Save them as `guy-1.json` and so on. Run `npx vitest run components/simulator` and the lab checks again. Expected: all pass, with his pours included. Commit as `Add Guy's recorded pours to the checks`.
- [ ] **Step 6: Ask Guy to do the ten rounds.** It passes if he picks v6 seven times or fewer **and** he says it feels right. If not, stop and find out what feels different before changing anything.

---

### Task 9: Words, docs and the final check

**Files:**

- Modify: `content/sections/index.ts`, `README.md`, `RATIONALE.md`, `CLAUDE.md`, `AGENTS.md`, `.claude/agents/simulator-engineer.md`, `.claude/agents/presentation-critic.md`
- Test: `content/sections/index.test.ts`

- [ ] **Step 1: Write the failing copy test**

```ts
it("does not claim the pattern is pure physics", () => {
  const text = [...SECTIONS.simulator.body, ...SECTIONS.recap.body]
    .map((p) => p.text)
    .join(" ");
  expect(text).not.toMatch(/not from a script/);
  expect(text).toMatch(/rules tuned by eye to match a real pour/);
});
```

- [ ] **Step 2: Run and see it fail.** Run: `npx vitest run content`. Expected: FAIL.
- [ ] **Step 3: Replace the two passages** with the spec's exact words. Have `research-validator` check them and keep only citations that still apply.
- [ ] **Step 4: Update the docs.**
  - `CLAUDE.md`: section 5's list of controls, the stack line, the `shaders/` line, and "Simulator architecture". Add the lab and the rule that v6 is the reference and Guy's judgment wins. The palette's origin in PourMyFriends stays; it is still true.
  - `simulator-engineer.md`: scope, fidelity target (v6), WebGL2 only, new controls. `presentation-critic.md:25`: the target is v6.
  - `README.md` and `AGENTS.md`: the engine description, and how to open the lab.
  - `RATIONALE.md`: keep the PourMyFriends row and add one saying why it was replaced: milk had no volume and the hand's speed was ignored. Correct the control list near line 93.
- [ ] **Step 5: Check for leftovers.** Run: `git grep -niE "pour height|pour angle|MacCormack|DEFAULT_SIM_CONFIG" -- ':!docs' ':!content/research'`. Expected: only lines about real-life pouring or the project's history.
- [ ] **Step 6: Run `accessibility-auditor`** on the simulator: keyboard use, status announcements, contrast, reduced motion. Fix what it finds, with a test for each fix that can have one.
- [ ] **Step 7: Run lint, typecheck, test and build**, in that order. Expected: all pass.
- [ ] **Step 8: Commit** as `Describe the new pour engine honestly`, then report to Guy and ask whether to push and open a pull request.

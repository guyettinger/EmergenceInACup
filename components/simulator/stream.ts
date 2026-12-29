/** Length of one simulation step, in seconds. */
export const STEP_SECONDS = 1 / 60;

/** How far a picture of the cup reaches from its center, in cup radii. */
export const VIEW_HALF = 1.06;

/** A position or direction in the cup: radius 1, center (0, 0), y up. */
export type Point = readonly [number, number];

/** Where the hand is for one step, and whether it is pouring. */
export interface HandInput {
  /** Left to right, in cup radii. */
  x: number;
  /** Bottom to top, in cup radii. */
  y: number;
  /** Whether milk is being poured. */
  down: boolean;
}

/**
 * The numbers that set how a pour feels. They keep the names used in
 * `docs/superpowers/reference/pour-v6.html`, which they must stay comparable to.
 * Lengths are in cup radii and times in seconds.
 */
export interface StreamParams {
  /** How much milk pours. */
  flow: number;
  /** How hard the stream drives the coffee toward the pourer. */
  push: number;
  /** How quickly motion settles. */
  drag: number;
  /** Cup fullness at which foam starts to show. */
  bloom: number;
  /** How much of the hand's own movement the stream passes on. */
  hand: number;
  /** Radius of the stream. */
  src: number;
  /** How far from the stream motion carries. */
  reach: number;
  /** How much the finishing line is thinned. */
  ease: number;
  /** How hard the final pull draws the surface along. */
  draw: number;
  /** How much the current calms as the hand climbs. */
  calm: number;
  /** How deep the pull cuts into the heart. */
  split: number;
  /** How far above the pull's start its wake begins. */
  above: number;
  /** How far the push fades when the hand holds still near the top. */
  round: number;
  /** Width of the cut made by the pull. */
  cutW: number;
  /** How far the pull travels before it lays milk again. */
  dry: number;
  /** How much the jug eases off as it empties. */
  jug: number;
  /** How strongly the lines inside the leaves show. */
  shade: number;
  /** White margin kept around a leaf line, in 1024ths of the picture. */
  edge: number;
  /** Width of a leaf line, relative to the stream. */
  core: number;
  /** Strength at which a leaf line starts to show. */
  cut: number;
  /** Softness of a leaf line's edge. */
  soft: number;
  /** Sideways hand speed at which leaf lines begin. */
  hv0: number;
  /** Sideways hand speed at which leaf lines are at full strength. */
  hv1: number;
  /** Sideways hand speed at which leaf lines begin to fade. */
  hv2: number;
  /** Sideways hand speed at which that fade is complete. */
  hv3: number;
  /** How slowly leaf lines respond to the hand. */
  lag: number;
  /** How much of a leaf line a very fast hand removes. */
  fade: number;
}

/** The values approved by feel in v6. */
export const DEFAULT_STREAM_PARAMS: Readonly<StreamParams> = Object.freeze({
  flow: 0.2,
  push: 14,
  drag: 1.2,
  bloom: 0.25,
  hand: 0.35,
  src: 0.02,
  reach: 0.35,
  ease: 0.5,
  draw: 1.6,
  calm: 0.5,
  split: 1.3,
  above: 0.2,
  round: 1,
  cutW: 0.03,
  dry: 0.2,
  jug: 0.35,
  shade: 0.9,
  edge: 3,
  core: 0.5,
  cut: 0.35,
  soft: 0.2,
  hv0: 0.3,
  hv1: 1,
  hv2: 1.4,
  hv3: 2.4,
  lag: 0.03,
  fade: 0.5,
});

/** What a pour remembers from one step to the next. */
export interface StreamState {
  /** Cup fullness, 0 to 1. */
  readonly fill: number;
  /** Where the hand was last step, or null when it was not pouring. */
  readonly lastHand: Point | null;
  /** Where the stream last met the surface. */
  readonly at: Point;
  /** Where the wake of the pull begins. */
  readonly wakeFrom: Point;
  /** Lowest point the hand has reached since foam rose. */
  readonly lowest: number;
  /** Height at which the hand's latest move down the cup began. */
  readonly highest: number;
  /** Sideways position of that point. */
  readonly highestX: number;
  /** Smoothed hand speed. */
  readonly pace: number;
  /** Smoothed leaf-line strength. */
  readonly lineStrength: number;
  /** Direction across the stream's path. */
  readonly side: Point;
}

/** One surface pass: a step is split into several when the hand moves fast. */
export interface SurfaceMove {
  /** Where the stream meets the surface. */
  at: Point;
  /** Where the wake begins. Equal to `at` unless the hand is pulling through. */
  wakeFrom: Point;
}

/** Everything the engine needs to move the liquid by one step. */
export interface StreamCommand {
  /** Where the stream meets the surface. */
  at: Point;
  /** Where the wake begins. */
  wakeFrom: Point;
  /** Downward pull along the wake, which splits the heart. */
  wakePull: number;
  /** Milk added per second. */
  flow: number;
  /** Radius of the stream. */
  sourceRadius: number;
  /** How far from the stream motion carries. */
  reach: number;
  /** How quickly motion settles. */
  drag: number;
  /** Push given to the liquid under the stream. */
  force: Point;
  /** Radius over which `force` acts. */
  forceRadius: number;
  /** One to eight surface passes that make up the step. */
  moves: SurfaceMove[];
  /** Strength of the leaf line laid with new milk. */
  lineAmount: number;
  /** Direction across the stream's path. */
  lineSide: Point;
  /** Width of the leaf line. */
  lineWidth: number;
  /** How much sinking milk lightens the crema. */
  lighten: number;
}

/** What is happening in the cup, in words. */
export type PourStatus =
  | "Ready"
  | "Filling"
  | "Foam is rising"
  | "Foam is on the surface"
  | "Cup is full";

/** Seconds of full flow, at the reference rate, that fill the cup. */
const FILL_SECONDS = 15;
const FILL_REFERENCE_FLOW = 0.14;
/** The stream can't pour closer to the rim than this. */
const MAX_STREAM_RADIUS = 0.93;
/** Half the range of fullness over which foam rises. */
const BLOOM_MARGIN = 0.05;
/** The hand must climb this far before a drop counts as the final pull. */
const MIN_CLIMB = 0.25;
/** Farthest the stream moves in one surface pass. */
const MAX_MOVE = 0.018;
const MAX_MOVES = 8;

/** 0 below `from`, 1 above `to`, and a smooth curve between. */
function ramp(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** How far to move toward a target in one step, for a given response time. */
function response(seconds: number): number {
  return 1 - Math.exp(-STEP_SECONDS / seconds);
}

/**
 * The state of an empty cup.
 * @returns A fresh state for {@link stepStream}.
 */
export function createStreamState(): StreamState {
  return {
    fill: 0,
    lastHand: null,
    at: [0, 0],
    wakeFrom: [0, 0],
    lowest: 9,
    highest: -9,
    highestX: 0,
    pace: 0,
    lineStrength: 0,
    side: [0, 1],
  };
}

/** Arguments for {@link stepStream}. */
interface StepStreamArgs {
  /** The state returned by the previous step. */
  state: StreamState;
  /** Where the hand is now. */
  hand: HandInput;
  /** How the pour behaves. */
  params: StreamParams;
}

/**
 * Turns one step of hand movement into instructions for the liquid. The same
 * input always gives the same result.
 *
 * The rising foam, the calming climb, the final pull and the leaf lines are
 * rules tuned by eye to match a real pour, not foam physics.
 * @param args - The previous state, the hand and the pour settings.
 * @returns The next state, and the command for the engine.
 */
export function stepStream({ state, hand, params: p }: StepStreamArgs): {
  state: StreamState;
  command: StreamCommand;
} {
  const pouring = hand.down && state.fill < 1;

  let now: Point = [hand.x, hand.y];
  const radius = Math.hypot(...now);
  if (radius > MAX_STREAM_RADIUS) {
    now = [
      (now[0] * MAX_STREAM_RADIUS) / radius,
      (now[1] * MAX_STREAM_RADIUS) / radius,
    ];
  }
  const from = (pouring && state.lastHand) || now;
  const dx = now[0] - from[0];
  const dy = now[1] - from[1];
  const distance = Math.hypot(dx, dy);
  const at = pouring ? now : state.at;

  let { lowest, highest, highestX } = state;
  if (pouring && state.fill > p.bloom + BLOOM_MARGIN) {
    lowest = Math.min(lowest, now[1]);
    const swinging = Math.abs(now[0] - highestX) > highest - now[1];
    if (now[1] >= highest || swinging || state.lastHand === null) {
      highest = now[1];
      highestX = now[0];
    }
  }

  // The final pull starts once the hand has climbed and then moves down more
  // than sideways. A move that goes further sideways is a swing, however tilted,
  // and a new press starts afresh. It is judged by position, not speed, so a
  // slow pull works.
  const drop = highest - lowest > MIN_CLIMB ? Math.max(0, highest - now[1]) : 0;
  const pulling = ramp(0.004, 0.05, drop);
  const pace =
    state.pace +
    ((pouring ? distance / STEP_SECONDS : 0) - state.pace) * response(0.04);

  // The jug empties, so the stream eases off through the climb.
  const jug =
    (1 - p.jug * ramp(0.35, 0.75, state.fill)) *
    (1 - 0.8 * ramp(0.8, 1, state.fill));
  // The pull first lays no milk, so it drags coffee into the pool and splits
  // the heart. Then it lays a tapering line of a set width at any hand speed;
  // if the hand stops, so does the milk.
  const line =
    ramp(p.dry, p.dry + 0.2, drop) *
    Math.min(
      jug,
      (pace * 0.06 * (1 - p.ease) * (1 - 0.35 * ramp(0.2, 1.3, drop))) / p.flow,
    );
  const strength = pouring ? jug + (line - jug) * pulling : 1;

  // The current is strong while the first leaves are laid low in the cup, then
  // calms as the hand climbs. Holding still near the top stops the push, so the
  // milk spreads into a round pool.
  const rise = lowest < 9 ? now[1] - lowest : 0;
  const calm =
    (1 - p.calm * ramp(0.08, 0.45, rise)) *
    (1 - p.round * ramp(0.4, 0.7, rise) * (1 - ramp(0.15, 0.7, pace)));

  // A stream moving sideways carries crema along its center, white on both
  // sides. A slow one lays clean white.
  const sideways = Math.abs(dx) / STEP_SECONDS;
  const lineStrength =
    state.lineStrength +
    (ramp(p.hv0, p.hv1, sideways) *
      (1 - p.fade * ramp(p.hv2, p.hv3, sideways)) -
      state.lineStrength) *
      response(p.lag);
  const side: Point =
    distance > 1e-5 ? [-dy / distance, dx / distance] : state.side;

  const fill = pouring
    ? Math.min(
        1,
        state.fill +
          (STEP_SECONDS * p.flow * strength) /
            FILL_REFERENCE_FLOW /
            FILL_SECONDS,
      )
    : state.fill;
  const foam = pouring
    ? ramp(p.bloom - BLOOM_MARGIN, p.bloom + BLOOM_MARGIN, fill)
    : 0;
  const sourceRadius = p.src * (0.5 + 0.5 * strength);
  const handForce = p.hand * 4;
  const force: Point = pouring
    ? [
        (dx / STEP_SECONDS) * handForce * strength,
        ((dy / STEP_SECONDS) * handForce - p.push * (0.4 + 0.6 * foam) * calm) *
          jug *
          (1 - pulling) -
          p.draw * pace * pulling,
      ]
    : [0, 0];
  const wakeFrom: Point = pouring
    ? [
        at[0] + (highestX - at[0]) * pulling,
        at[1] + (highest + p.above - at[1]) * pulling,
      ]
    : state.wakeFrom;

  const count = Math.min(
    MAX_MOVES,
    Math.max(1, Math.ceil(distance / MAX_MOVE)),
  );
  const moves = Array.from({ length: count }, (_, i): SurfaceMove => {
    const t = (i + 1) / count;
    const point: Point = pouring ? [from[0] + dx * t, from[1] + dy * t] : at;
    return { at: point, wakeFrom: pulling > 0 ? wakeFrom : point };
  });

  return {
    state: {
      fill,
      lastHand: pouring ? now : null,
      at,
      wakeFrom,
      lowest,
      highest,
      highestX,
      pace,
      lineStrength,
      side,
    },
    command: {
      at,
      wakeFrom,
      wakePull: pouring
        ? p.split * pulling * pace * (1 - ramp(0.3, 0.9, drop))
        : 0,
      flow: pouring ? p.flow * foam * strength : 0,
      sourceRadius,
      reach: p.reach,
      drag: p.drag,
      force,
      forceRadius:
        0.11 * (1 - pulling) * (0.4 + 0.6 * strength) + pulling * p.cutW,
      moves,
      lineAmount: lineStrength * (1 - pulling),
      lineSide: side,
      lineWidth: sourceRadius * p.core,
      lighten: pouring ? 1.2 * (1 - foam) : 0,
    },
  };
}

/**
 * Describes the cup for the status line.
 * @param fill - Cup fullness, 0 to 1.
 * @param bloom - Fullness at which foam rises.
 * @returns The status text.
 */
export function pourStatus(fill: number, bloom: number): PourStatus {
  if (fill === 0) return "Ready";
  if (fill >= 1) return "Cup is full";
  if (fill < bloom - BLOOM_MARGIN) return "Filling";
  if (fill < bloom + BLOOM_MARGIN) return "Foam is rising";
  return "Foam is on the surface";
}

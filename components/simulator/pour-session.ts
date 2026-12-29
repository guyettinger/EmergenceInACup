import { createFrameClock } from "./frame-clock";
import { scriptedRosetta, type PourRecording } from "./pour-recording";
import { createSteadyHand } from "./steady-hand";
import {
  createStreamState,
  pourStatus,
  stepStream,
  type HandInput,
  type PourStatus,
  type StreamCommand,
  type StreamParams,
} from "./stream";

/**
 * Steps without pouring before the simulation rests. By then the liquid is
 * still, so running on would only use battery and lengthen the recording.
 */
const REST_AFTER_STEPS = 600;

/** The part of the engine a session needs. */
export interface PourSurface {
  /** Returns the cup to plain coffee. */
  empty(): void;
  /** Moves the liquid by one step. */
  step(command: StreamCommand): void;
  /**
   * Draws the cup.
   * @param shade - How strongly the leaf lines show.
   */
  draw(shade: number): void;
}

/** Who is pouring. */
export type PourMode = "live" | "demo" | "replay";

/** What the page needs to know after each frame. */
export interface PourSnapshot {
  /** What is happening in the cup. */
  status: PourStatus;
  /** Cup fullness, 0 to 1. */
  fill: number;
  /** Who is pouring. */
  mode: PourMode;
  /** Whether there is a visitor's pour to replay. */
  canReplay: boolean;
}

/** One cup: takes the visitor's hand or a saved pour and runs the surface. */
export interface PourSession {
  /** Starts pouring. Empties the cup first if the demo or a replay was in it. */
  press(x: number, y: number): void;
  /** Moves the stream. Ignored unless pouring. */
  move(x: number, y: number): void;
  /** Whether the visitor is pouring. False again if the cup fills, is hidden or is emptied. */
  isPouring(): boolean;
  /** Stops pouring. A steadied pour first finishes the movement under way. */
  release(): void;
  /** Whether to smooth the hand. For a mouse or trackpad, which are jerky. */
  setSteady(steady: boolean): void;
  /** Empties the cup and plays the scripted rosetta. */
  playDemo(): void;
  /** Empties the cup and plays the visitor's last pour. */
  replay(): void;
  /** Empties the cup and forgets the visitor's last pour. */
  reset(): void;
  /** Pauses while the cup can't be seen. Leaving ends a live pour. */
  setVisible(visible: boolean): void;
  /** Runs whatever is due by `now`, in milliseconds. Call once a frame. */
  frame(now: number): PourSnapshot;
  /** The visitor's last pour, or null if there isn't one. */
  recording(name: string): PourRecording | null;
}

/** Arguments for {@link createPourSession}. */
interface CreatePourSessionArgs {
  /** Where to pour. */
  surface: PourSurface;
  /** Read at every step, so sliders take effect at once. */
  getParams: () => StreamParams;
}

/**
 * Creates a session around an empty cup.
 * @param args - The surface and the current settings.
 * @returns The session.
 */
export function createPourSession({
  surface,
  getParams,
}: CreatePourSessionArgs): PourSession {
  const clock = createFrameClock();
  let state = createStreamState();
  let mode: PourMode = "live";
  let hand: HandInput = { x: 0, y: 0, down: false };
  const steadyHand = createSteadyHand();
  let steady = false;
  /** Whether the milk must lift for a step, so a press starts where it lands. */
  let lift = false;
  let visible = true;
  let idleSteps = REST_AFTER_STEPS;
  let drawnShade: number | null = null;
  /** The visitor's last pour. */
  let recorded: HandInput[] = [];
  let recordedParams: StreamParams | null = null;
  /** Steps still to play in the demo or a replay. */
  let playlist: HandInput[] = [];
  let played = 0;

  function startCup(nextMode: PourMode, hands: HandInput[] = []): void {
    surface.empty();
    state = createStreamState();
    mode = nextMode;
    playlist = hands;
    played = 0;
    hand = { ...hand, down: false };
    idleSteps = hands.length > 0 ? 0 : REST_AFTER_STEPS;
    drawnShade = null;
    steadyHand.putDown();
    lift = false;
    clock.restart();
  }

  function run(next: HandInput, params: StreamParams): void {
    const result = stepStream({ state, hand: next, params });
    state = result.state;
    surface.step(result.command);
    idleSteps = next.down ? 0 : idleSteps + 1;
  }

  const isResting = () =>
    idleSteps >= REST_AFTER_STEPS && !hand.down && played >= playlist.length;

  return {
    press(x, y) {
      if (hand.down) return;
      if (mode !== "live") {
        startCup("live");
        recorded = [];
      }
      if (isResting()) clock.restart();
      // The last pour may still be finishing its movement.
      lift = recorded.at(-1)?.down ?? false;
      steadyHand.putDown();
      hand = { x, y, down: true };
    },
    move(x, y) {
      if (hand.down) hand = { x, y, down: true };
    },
    isPouring: () => hand.down,
    release() {
      hand = { ...hand, down: false };
    },
    setSteady(next) {
      if (next === steady) return;
      steady = next;
      steadyHand.putDown();
    },
    playDemo() {
      startCup("demo", scriptedRosetta());
    },
    replay() {
      if (recorded.length > 0) startCup("replay", recorded);
    },
    reset() {
      startCup("live");
      recorded = [];
    },
    setVisible(next) {
      if (next === visible) return;
      visible = next;
      hand = { ...hand, down: false };
      steadyHand.putDown();
      clock.restart();
    },
    frame(now) {
      const params = getParams();
      if (visible) {
        let stepped = false;
        if (!isResting()) {
          for (const due of clock.advance(now, hand)) {
            if (isResting()) break;
            if (mode === "live") {
              let live = due;
              if (lift) live = { ...due, down: false };
              else if (steady) live = steadyHand.follow(due);
              lift = false;
              recorded.push(live);
              recordedParams = params;
              run(live, params);
            } else {
              const next = playlist[played] ?? { ...due, down: false };
              played += 1;
              run(next, params);
            }
            stepped = true;
          }
          // A full cup takes no more milk. Without this, a pour started by a
          // click would run on until the visitor clicked again.
          if (mode === "live" && state.fill >= 1) {
            hand = { ...hand, down: false };
            steadyHand.putDown();
          }
        }
        if (stepped || drawnShade !== params.shade) {
          surface.draw(params.shade);
          drawnShade = params.shade;
        }
      }
      return {
        status: pourStatus(state.fill, params.bloom),
        fill: state.fill,
        mode,
        canReplay: recorded.length > 0,
      };
    },
    recording(name) {
      if (recorded.length === 0 || recordedParams === null) return null;
      return {
        version: 1,
        name,
        params: { ...recordedParams },
        hands: recorded.slice(),
      };
    },
  };
}

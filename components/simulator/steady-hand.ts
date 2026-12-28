import { STEP_SECONDS, type HandInput } from "./stream";

/**
 * How fast the jug swings by itself, in radians per second. Lower filters more
 * shake but trails further behind. At 15 the stream trails by about 90 ms.
 */
const SWING_RATE = 15;
/**
 * How strongly that swing is held back: 1 stops it carrying past the hand, less
 * lets it carry on a little, like a hanging pitcher. At 0.7 a swing of one and a
 * half cycles a second keeps over nine tenths of its width.
 */
const HOLD = 0.7;
/** After the button is let go, pour on until this close to the mouse. */
const ARRIVED = 0.02;

/** Smooths a mouse or trackpad, as the weight of a full jug would. */
export interface SteadyHand {
  /**
   * Moves the jug one step toward the hand. A press starts exactly where it
   * lands. Letting go mid-movement pours on briefly, so a fast final pull still
   * reaches the point where the hand stopped.
   * @param hand - Where the mouse is, and whether its button is down.
   * @returns Where to pour for this step.
   */
  follow(hand: HandInput): HandInput;
  /** Stops pouring at once. */
  putDown(): void;
}

/** One step of a lightly held pendulum pulled toward `target`. */
function swing(position: number, speed: number, target: number) {
  const slowing = HOLD * SWING_RATE;
  const turning = SWING_RATE * Math.sqrt(1 - HOLD * HOLD);
  const decay = Math.exp(-slowing * STEP_SECONDS);
  const cos = Math.cos(turning * STEP_SECONDS);
  const sin = Math.sin(turning * STEP_SECONDS) / turning;
  const offset = position - target;
  return {
    position:
      target + decay * (offset * cos + (speed + slowing * offset) * sin),
    speed:
      decay *
      (speed * cos -
        (SWING_RATE * SWING_RATE * offset + slowing * speed) * sin),
  };
}

/**
 * Creates a hand that is not pouring.
 * @returns The hand.
 */
export function createSteadyHand(): SteadyHand {
  let jug: { x: number; y: number; vx: number; vy: number } | null = null;

  return {
    follow(hand) {
      if (jug === null) {
        if (hand.down) jug = { x: hand.x, y: hand.y, vx: 0, vy: 0 };
        return hand;
      }
      const x = swing(jug.x, jug.vx, hand.x);
      const y = swing(jug.y, jug.vy, hand.y);
      jug = { x: x.position, y: y.position, vx: x.speed, vy: y.speed };
      if (!hand.down && Math.hypot(jug.x - hand.x, jug.y - hand.y) <= ARRIVED) {
        jug = null;
        return hand;
      }
      return { x: jug.x, y: jug.y, down: true };
    },
    putDown() {
      jug = null;
    },
  };
}

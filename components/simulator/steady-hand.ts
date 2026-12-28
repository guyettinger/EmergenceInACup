import { STEP_SECONDS, type HandInput } from "./stream";

/**
 * How tightly the stream follows the mouse, per second. Higher follows sooner
 * but lets more of the shake through. At 25 the stream trails by about 80 ms,
 * and a swing of one and a half cycles a second keeps nine tenths of its width.
 */
const FOLLOW_RATE = 25;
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

/** One step of a spring that settles as fast as it can without overshooting. */
function spring(position: number, speed: number, target: number) {
  const decay = Math.exp(-FOLLOW_RATE * STEP_SECONDS);
  const offset = position - target;
  const change = (speed + FOLLOW_RATE * offset) * STEP_SECONDS;
  return {
    position: target + (offset + change) * decay,
    speed: (speed - FOLLOW_RATE * change) * decay,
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
      const x = spring(jug.x, jug.vx, hand.x);
      const y = spring(jug.y, jug.vy, hand.y);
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

import { STEP_SECONDS, type HandInput } from "./stream";

/** Longest stretch of missed time to catch up on, in seconds. */
const MAX_BACKLOG = 0.05;
/** Absorbs rounding, so a 60 Hz screen gives exactly one step per frame. */
const EPSILON = 1e-6;

/** Turns screen frames, which vary in length, into equal simulation steps. */
export interface FrameClock {
  /**
   * The steps due by now, with the hand's movement spread evenly across them.
   * @param now - The time in milliseconds.
   * @param hand - Where the hand is now.
   */
  advance(now: number, hand: HandInput): HandInput[];
  /** Forgets elapsed time, for example after a pause. */
  restart(): void;
}

/**
 * Creates a clock that has not started.
 * @returns The clock.
 */
export function createFrameClock(): FrameClock {
  let lastTime: number | null = null;
  let lastHand: HandInput | null = null;
  let backlog = 0;

  return {
    advance(now, hand) {
      if (lastTime === null || lastHand === null) {
        lastTime = now;
        lastHand = hand;
        return [];
      }
      backlog = Math.min(backlog + (now - lastTime) / 1000, MAX_BACKLOG);
      lastTime = now;
      const count = Math.floor(backlog / STEP_SECONDS + EPSILON);
      if (count === 0) return [];
      backlog = Math.max(0, backlog - count * STEP_SECONDS);

      const from = lastHand.down && hand.down ? lastHand : hand;
      lastHand = hand;
      return Array.from({ length: count }, (_, i) => {
        const t = (i + 1) / count;
        return {
          x: from.x + (hand.x - from.x) * t,
          y: from.y + (hand.y - from.y) * t,
          down: hand.down,
        };
      });
    },
    restart() {
      lastTime = null;
      lastHand = null;
      backlog = 0;
    },
  };
}

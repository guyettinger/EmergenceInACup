import { SURFACE_SIZES, type SurfaceSize } from "./pour-engine";

/** Frames looked at before deciding. */
const SAMPLE_FRAMES = 60;
/** A typical frame longer than this misses 60 frames a second. */
const SLOW_FRAME_MS = 20;
/** A drop must make frames at least this much shorter to be worth keeping. */
const WORTHWHILE = 0.9;
/** Longer gaps are pauses, not slow frames. */
const PAUSE_MS = 250;

/** Picks how sharp the surface picture can be on this device. */
export interface SurfaceQuality {
  /**
   * Takes the length of one frame.
   * @returns A new size when it should change, otherwise null.
   */
  sample(frameMs: number): SurfaceSize | null;
}

/**
 * Starts at the sharpest size and drops while frames are slow. If a drop
 * doesn't help, the graphics card isn't what's slow (a phone in low-power mode
 * shows 30 frames a second whatever the size), so it goes back and stays there.
 * @returns The picker.
 */
export function createSurfaceQuality(): SurfaceQuality {
  let index = 0;
  let previousMedian: number | null = null;
  /** Whether the last look at the sharpest size was slow too. */
  let slowBefore = false;
  let settled = false;
  let frames: number[] = [];

  return {
    sample(frameMs) {
      if (settled || frameMs > PAUSE_MS) return null;
      frames.push(frameMs);
      if (frames.length < SAMPLE_FRAMES) return null;
      const median = frames.sort((a, b) => a - b)[SAMPLE_FRAMES / 2];
      frames = [];

      if (previousMedian !== null && median > previousMedian * WORTHWHILE) {
        settled = true;
        index -= 1;
        return SURFACE_SIZES[index];
      }
      if (median <= SLOW_FRAME_MS || index === SURFACE_SIZES.length - 1) {
        settled = index === SURFACE_SIZES.length - 1;
        previousMedian = null;
        slowBefore = false;
        return null;
      }
      // One slow second may only be the page loading.
      if (index === 0 && !slowBefore) {
        slowBefore = true;
        return null;
      }
      previousMedian = median;
      index += 1;
      return SURFACE_SIZES[index];
    },
  };
}

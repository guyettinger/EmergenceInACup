import { type SimConfig } from "./fluid-engine";
import type { PourParams } from "./types";

/** Steamed-milk temperature band (°C) the {@link PourParams.milkTemperature} slider spans. */
const TEMP_MIN = 50;
const TEMP_MAX = 70;

/** Velocity dissipation at the cold / hot ends of the temperature band. */
const DISSIPATION_COLD = 1.56;
const DISSIPATION_HOT = 0.4;

/** Lateral spread multiplier (on flow rate) at the cold / hot ends. */
const SPREAD_COLD = 0.85;
const SPREAD_HOT = 1.15;

/** Largest cup tilt the angle slider expresses, in degrees. */
const MAX_TILT_DEGREES = 20;

/** Clamp `v` to `[lo, hi]`. */
function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * Translate the five article-facing {@link PourParams} into the underlying
 * engine knobs. Height/speed/flow-rate map straight through; temperature and
 * angle are the two concepts the engine does not model natively:
 *
 * - **Milk temperature** is a *teaching analogy*, not a cited measurement (see
 *   CLAUDE.md §"Content & research conventions"): cooler milk reads as more
 *   viscous, so the velocity field settles faster (higher dissipation) and
 *   spreads a little less; warmer milk is looser. The band is tuned so the
 *   default (~60 °C) reproduces the original `VELOCITY_DISSIPATION` of 0.98.
 * - **Pour angle** becomes a normalized lateral tilt that the engine applies as
 *   a gentle per-frame body force, so the pattern leans the way the cup tilts.
 *
 * All outputs are clamped to the engine's tuned envelope.
 * @param p - The current pour parameters.
 * @returns The subset of {@link SimConfig} fields to apply onto the live config.
 */
export function deriveSimConfig(p: PourParams): Partial<SimConfig> {
  const t = clamp((p.milkTemperature - TEMP_MIN) / (TEMP_MAX - TEMP_MIN), 0, 1);
  const velocityDissipation =
    DISSIPATION_COLD + t * (DISSIPATION_HOT - DISSIPATION_COLD);
  const tempSpread = SPREAD_COLD + t * (SPREAD_HOT - SPREAD_COLD);
  const tilt = clamp(p.pourAngle / MAX_TILT_DEGREES, -1, 1);

  return {
    PITCHER_HEIGHT: clamp(p.pourHeight, 0, 1),
    SPLAT_FORCE: clamp(p.pourSpeed, 10, 1000),
    SPLAT_RADIUS: clamp(p.flowRate * tempSpread, 0.3, 12),
    VELOCITY_DISSIPATION: velocityDissipation,
    TILT_X: tilt,
    TILT_Y: 0,
  };
}

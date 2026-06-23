import { describe, expect, it } from "vitest";
import { DEFAULT_SIM_CONFIG } from "./fluid-engine";
import { deriveSimConfig } from "./pour-mapping";
import { DEFAULT_POUR_PARAMS, type PourParams } from "./types";

/** Build pour params from the defaults with selective overrides. */
function withPour(overrides: Partial<PourParams>): PourParams {
  return { ...DEFAULT_POUR_PARAMS, ...overrides };
}

describe("deriveSimConfig", () => {
  it("reproduces the tuned engine defaults at the neutral (60°C) temperature", () => {
    // The temperature analogy is anchored at 60°C, where spread = 1 and the
    // velocity dissipation matches the engine default. (The default pour params
    // sit slightly below this on purpose, so milk reads a touch cooler.)
    const c = deriveSimConfig(
      withPour({
        pourHeight: DEFAULT_SIM_CONFIG.PITCHER_HEIGHT,
        pourSpeed: DEFAULT_SIM_CONFIG.SPLAT_FORCE,
        flowRate: DEFAULT_SIM_CONFIG.SPLAT_RADIUS,
        milkTemperature: 60,
      }),
    );
    expect(c.PITCHER_HEIGHT).toBe(DEFAULT_SIM_CONFIG.PITCHER_HEIGHT);
    expect(c.SPLAT_FORCE).toBe(DEFAULT_SIM_CONFIG.SPLAT_FORCE);
    expect(c.SPLAT_RADIUS).toBeCloseTo(DEFAULT_SIM_CONFIG.SPLAT_RADIUS, 5);
    expect(c.VELOCITY_DISSIPATION).toBeCloseTo(
      DEFAULT_SIM_CONFIG.VELOCITY_DISSIPATION,
      5,
    );
  });

  it("maps height, speed, and flow rate straight through", () => {
    const c = deriveSimConfig(
      // Pin temperature to the neutral 60°C so the spread factor is exactly 1.
      withPour({
        pourHeight: 0.7,
        pourSpeed: 320,
        flowRate: 6,
        milkTemperature: 60,
      }),
    );
    expect(c.PITCHER_HEIGHT).toBe(0.7);
    expect(c.SPLAT_FORCE).toBe(320);
    expect(c.SPLAT_RADIUS).toBeCloseTo(6, 5);
  });

  it("makes cooler milk more viscous (higher dissipation) than warmer milk", () => {
    const cold = deriveSimConfig(withPour({ milkTemperature: 50 }));
    const hot = deriveSimConfig(withPour({ milkTemperature: 70 }));
    expect(cold.VELOCITY_DISSIPATION!).toBeGreaterThan(
      hot.VELOCITY_DISSIPATION!,
    );
  });

  it("spreads warmer milk wider than cooler milk for the same flow rate", () => {
    const cold = deriveSimConfig(
      withPour({ milkTemperature: 50, flowRate: 5 }),
    );
    const hot = deriveSimConfig(withPour({ milkTemperature: 70, flowRate: 5 }));
    expect(hot.SPLAT_RADIUS!).toBeGreaterThan(cold.SPLAT_RADIUS!);
  });

  it("produces no tilt at a level cup and flips direction with the angle sign", () => {
    const level = deriveSimConfig(withPour({ pourAngle: 0 }));
    expect(level.TILT_X).toBe(0);
    expect(level.TILT_Y).toBe(0);

    const left = deriveSimConfig(withPour({ pourAngle: -10 }));
    const right = deriveSimConfig(withPour({ pourAngle: 10 }));
    expect(Math.sign(left.TILT_X!)).toBe(-1);
    expect(Math.sign(right.TILT_X!)).toBe(1);
    expect(left.TILT_X).toBeCloseTo(-right.TILT_X!, 5);
  });

  it("clamps outputs to the engine's tuned envelope", () => {
    const extreme = deriveSimConfig(
      withPour({
        pourHeight: 5,
        pourSpeed: 9000,
        flowRate: 100,
        pourAngle: 90,
      }),
    );
    expect(extreme.PITCHER_HEIGHT).toBeLessThanOrEqual(1);
    expect(extreme.SPLAT_FORCE).toBeLessThanOrEqual(1000);
    expect(extreme.SPLAT_RADIUS).toBeLessThanOrEqual(12);
    expect(Math.abs(extreme.TILT_X!)).toBeLessThanOrEqual(1);
  });
});

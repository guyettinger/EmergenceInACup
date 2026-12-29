import { describe, expect, it } from "vitest";
import { createSteadyHand } from "./steady-hand";
import { STEP_SECONDS, type HandInput } from "./stream";

const SWING = 0.3;
const swingAt = (step: number) =>
  SWING * Math.sin(2 * Math.PI * 1.5 * step * STEP_SECONDS);

/** Average change in hand speed from one step to the next. */
function roughness(xs: number[]): number {
  const speeds = xs.slice(1).map((x, i) => (x - xs[i]) / STEP_SECONDS);
  const jumps = speeds.slice(1).map((speed, i) => Math.abs(speed - speeds[i]));
  return jumps.reduce((sum, jump) => sum + jump, 0) / jumps.length;
}

describe("steady hand", () => {
  it("starts exactly where the press lands", () => {
    const steady = createSteadyHand();
    expect(steady.follow({ x: 0.4, y: -0.2, down: true })).toEqual({
      x: 0.4,
      y: -0.2,
      down: true,
    });
  });

  it("evens out a jerky swing and keeps its width", () => {
    const steady = createSteadyHand();
    const jerky: number[] = [];
    const smooth: number[] = [];
    for (let i = 0; i < 400; i++) {
      // Every other report from the mouse is late, and the hand shakes.
      const x = swingAt(i - (i % 2)) + 0.02 * Math.sin(i * 0.76);
      jerky.push(x);
      smooth.push(steady.follow({ x, y: 0, down: true }).x);
    }
    expect(roughness(smooth)).toBeLessThan(roughness(jerky) / 4);
    const width = Math.max(...smooth.slice(100));
    expect(width).toBeGreaterThan(SWING * 0.85);
    expect(width).toBeLessThan(SWING * 1.05);
  });

  it.each([
    { what: "a normal swing", rate: 1.5, least: 0.9, most: 1 },
    { what: "a shaking hand", rate: 7.3, least: 0, most: 0.15 },
  ])("passes the right amount of $what", ({ rate, least, most }) => {
    const steady = createSteadyHand();
    const xs: number[] = [];
    for (let i = 0; i < 600; i++) {
      const x = SWING * Math.sin(2 * Math.PI * rate * i * STEP_SECONDS);
      xs.push(steady.follow({ x, y: 0, down: true }).x);
    }
    const kept = Math.max(...xs.slice(200)) / SWING;
    expect(kept).toBeGreaterThanOrEqual(least);
    expect(kept).toBeLessThanOrEqual(most);
  });

  it("finishes a fast pull after the button is let go", () => {
    const steady = createSteadyHand();
    let y = 0.7;
    for (; y > -0.7; y -= 0.04) steady.follow({ x: 0, y, down: true });
    const steps: HandInput[] = [];
    for (let i = 0; i < 60; i++) {
      steps.push(steady.follow({ x: 0, y, down: false }));
    }
    const pouring = steps.filter((step) => step.down);
    expect(pouring.at(-1)?.y).toBeLessThan(y + 0.04);
    expect(pouring.length).toBeLessThan(15);
    expect(steps.at(-1)?.down).toBe(false);
  });

  it("stops at once when let go while still", () => {
    const steady = createSteadyHand();
    for (let i = 0; i < 60; i++) steady.follow({ x: 0.1, y: 0, down: true });
    expect(steady.follow({ x: 0.1, y: 0, down: false }).down).toBe(false);
  });

  it("starts fresh after being put down", () => {
    const steady = createSteadyHand();
    steady.follow({ x: 0.5, y: 0, down: true });
    steady.putDown();
    expect(steady.follow({ x: -0.5, y: 0, down: true }).x).toBe(-0.5);
  });
});

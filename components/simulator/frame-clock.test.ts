import { describe, expect, it } from "vitest";
import { createFrameClock } from "./frame-clock";
import type { HandInput } from "./stream";

const at = (x: number, down = true): HandInput => ({ x, y: 0, down });

/** Total steps over one second at a refresh rate. */
function stepsInOneSecond(rate: number): number[] {
  const clock = createFrameClock();
  clock.advance(0, at(0));
  return Array.from(
    { length: rate },
    (_, i) => clock.advance(((i + 1) * 1000) / rate, at(0)).length,
  );
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe("createFrameClock", () => {
  it("gives one step per frame at 60 Hz", () => {
    expect(new Set(stepsInOneSecond(60))).toEqual(new Set([1]));
  });

  it("gives two steps per frame at 30 Hz", () => {
    expect(new Set(stepsInOneSecond(30))).toEqual(new Set([2]));
  });

  it("gives 60 steps a second at 144 Hz", () => {
    expect(sum(stepsInOneSecond(144))).toBe(60);
  });

  it("spreads the hand across the steps of a slow frame", () => {
    const clock = createFrameClock();
    clock.advance(0, at(0));
    const xs = clock.advance(1000 / 30, at(0.2)).map((hand) => hand.x);
    expect(xs).toEqual([0.1, 0.2]);
  });

  it("carries movement over from a frame that had no step", () => {
    const clock = createFrameClock();
    clock.advance(0, at(0));
    expect(clock.advance(5, at(0.1))).toEqual([]);
    const xs = clock.advance(1000 / 30, at(0.4)).map((hand) => hand.x);
    expect(xs).toEqual([0.2, 0.4]);
  });

  it("does not sweep in from where the hand was before the press", () => {
    const clock = createFrameClock();
    clock.advance(0, at(-0.5, false));
    expect(clock.advance(1000 / 30, at(0.3))).toEqual([at(0.3), at(0.3)]);
  });

  it("runs at most three steps after a long gap", () => {
    const clock = createFrameClock();
    clock.advance(0, at(0));
    expect(clock.advance(5000, at(0))).toHaveLength(3);
    expect(clock.advance(5000 + 1000 / 60, at(0))).toHaveLength(1);
  });

  it("gives no steps on the first frame after a restart", () => {
    const clock = createFrameClock();
    expect(clock.advance(0, at(0))).toEqual([]);
    clock.advance(1000 / 60, at(0));
    clock.restart();
    expect(clock.advance(9000, at(0))).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import {
  createStreamState,
  DEFAULT_STREAM_PARAMS,
  pourStatus,
  stepStream,
  type HandInput,
  type StreamParams,
} from "./stream";
import { expectSameAsV6, v6Params, v6Script } from "./testing/v6-reference";

function hold(steps: number, hand: Partial<HandInput> = {}): HandInput[] {
  return Array.from({ length: steps }, () => ({
    x: 0,
    y: -0.2,
    down: true,
    ...hand,
  }));
}

const script = v6Script();

const POURS: Record<string, HandInput[]> = {
  scripted: script,
  wobbly: script.map((hand, i) => ({
    ...hand,
    x: hand.x + 0.02 * Math.sin(i * 0.31),
    y: hand.y + 0.015 * Math.sin(i * 0.47),
  })),
  hold: hold(540),
  "two presses": [
    ...script.slice(0, 200),
    ...hold(60, { x: 0.3, y: 0, down: false }),
    ...script.slice(200),
  ],
  "outside the cup": hold(300, { y: 1.2 }).map((hand, i) => ({
    ...hand,
    x: 1.5 * Math.sin(i / 9),
  })),
  overfull: hold(1200, { y: 0 }),
};

const CHANGES: Partial<StreamParams>[] = [
  { flow: 0.1 },
  { flow: 0.3 },
  { push: 0 },
  { push: 30 },
  { drag: 2.4 },
  { split: 0 },
  { split: 3 },
];

describe("stepStream", () => {
  it("has v6's defaults", () => {
    expect(DEFAULT_STREAM_PARAMS).toEqual(v6Params());
  });

  it.each(Object.entries(POURS))(
    "matches v6 at every step: %s",
    (_name, hands) => {
      expectSameAsV6(hands);
    },
  );

  it.each(CHANGES)("matches v6 with %o", (params) => {
    expectSameAsV6(script, params);
  });

  it("does not change the state it is given", () => {
    const state = Object.freeze(createStreamState());
    const before = { ...state };
    const [hand] = script;
    const next = stepStream({ state, hand, params: DEFAULT_STREAM_PARAMS });
    expect(state).toEqual(before);
    expect(next.state.fill).toBeGreaterThan(0);
  });
});

describe("pourStatus", () => {
  it.each([
    [0, "Ready"],
    [0.1, "Filling"],
    [0.25, "Foam is rising"],
    [0.5, "Foam is on the surface"],
    [1, "Cup is full"],
  ])("at fill %f says %s", (fill, status) => {
    expect(pourStatus(fill, 0.25)).toBe(status);
  });
});

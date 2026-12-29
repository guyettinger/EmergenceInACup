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
  hold: hold(540),
  "two presses": [
    ...script.slice(0, 200),
    ...hold(60, { x: 0.3, y: 0, down: false }),
    ...script.slice(200),
  ],
  "outside the cup": hold(300, { y: 0 }).map((hand, i) => ({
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
    // v6 also has `cleft`, which is 0 there and so does nothing.
    const { cleft, ...expected } = v6Params();
    expect(cleft).toBe(0);
    expect(DEFAULT_STREAM_PARAMS).toEqual(expected);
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

/** Fills the cup, swings low, then climbs with `path` added to the swing. */
function climb(path: (swing: number) => { x: number; y: number }): HandInput[] {
  return Array.from({ length: 600 }, (_, i) => {
    const t = i / 60;
    const height = Math.min(1, Math.max(0, (t - 6) / 3));
    const swing = t > 2.6 ? Math.sin(2 * Math.PI * 1.6 * (t - 2.6)) : 0;
    const { x, y } = path(swing * (1 - height / 2));
    return { x, y: y - 0.2 + 0.7 * height, down: true };
  });
}

const upright = climb((swing) => ({ x: 0.25 * swing, y: 0 }));

/** Runs a pour and returns its commands. */
function pour(hands: HandInput[]) {
  let state = createStreamState();
  return hands.map((hand) => {
    const next = stepStream({ state, hand, params: DEFAULT_STREAM_PARAMS });
    state = next.state;
    return next.command;
  });
}

describe("the final pull", () => {
  it.each([
    ["diagonal", 0.06, (s: number) => s],
    ["steep diagonal", 0.12, (s: number) => s],
    ["curved like a pendulum", 0.1, (s: number) => s * s],
  ])("is not mistaken for a swing that is %s", (_name, size, shape) => {
    const swung = pour(
      climb((swing) => ({ x: 0.25 * swing, y: size * shape(swing) })),
    ).slice(300);
    const straight = pour(upright).slice(300);
    swung.forEach((command, i) => {
      expect(command.flow).toBeGreaterThan(straight[i].flow * 0.7);
    });
  });

  it.each([
    ["straight", 0],
    ["leaning", 0.3],
  ])("still thins the milk and splits the heart when %s", (_name, lean) => {
    const pull = Array.from({ length: 40 }, (_, i) => ({
      x: lean * i * 0.03,
      y: 0.5 - i * 0.03,
      down: true,
    }));
    const commands = pour([...upright, ...hold(30, { y: 0.5 }), ...pull]);
    const during = commands.slice(-pull.length);
    expect(Math.min(...during.map((c) => c.flow))).toBeLessThan(0.02);
    expect(Math.max(...during.map((c) => c.wakePull))).toBeGreaterThan(1);
  });

  it("works as a separate pour that starts above the milk", () => {
    const pull = Array.from({ length: 30 }, (_, i) => ({
      x: 0,
      y: 0.6 - i * 0.03,
      down: true,
    }));
    const commands = pour([
      ...hold(400),
      ...hold(20, { down: false }),
      ...pull,
    ]);
    expect(Math.max(...commands.map((c) => c.wakePull))).toBeGreaterThan(1);
  });

  it("does not carry over to a new pour lower in the cup", () => {
    const commands = pour([
      ...upright,
      ...hold(20, { y: 0.5, down: false }),
      ...hold(60, { y: -0.1 }),
    ]);
    expect(commands.at(-1)?.flow).toBeGreaterThan(0.05);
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

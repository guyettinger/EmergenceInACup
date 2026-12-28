import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  parseRecording,
  scriptedRosetta,
  serializeRecording,
  type PourRecording,
} from "./pour-recording";
import { DEFAULT_STREAM_PARAMS } from "./stream";
import { expectSameAsV6, v6Script } from "./testing/v6-reference";

const FIXTURES = join(process.cwd(), "components/simulator/fixtures/pours");

const recording: PourRecording = {
  version: 1,
  name: "short",
  params: { ...DEFAULT_STREAM_PARAMS, flow: 0.25 },
  hands: [
    { x: 0.1, y: -0.2, down: true },
    { x: 1 / 3, y: 0, down: false },
  ],
};

describe("scriptedRosetta", () => {
  it("plays v6's scripted rosetta", () => {
    const expected = v6Script();
    const actual = scriptedRosetta();
    expect(actual).toHaveLength(expected.length);
    actual.forEach((hand, i) => {
      expect(hand.x).toBeCloseTo(expected[i].x, 12);
      expect(hand.y).toBeCloseTo(expected[i].y, 12);
      expect(hand.down).toBe(expected[i].down);
    });
  });
});

describe("recordings", () => {
  it("come back exactly after saving", () => {
    expect(parseRecording(serializeRecording(recording))).toEqual(recording);
  });

  it.each([
    ["nothing", ""],
    ["an empty object", "{}"],
    ["a list", "[]"],
    ["null", "null"],
    ["another version", JSON.stringify({ ...recording, version: 2 })],
    ["missing settings", JSON.stringify({ ...recording, params: {} })],
    [
      "text for a number",
      JSON.stringify({ ...recording, hands: [{ x: "1", y: 0, down: true }] }),
    ],
    [
      "a missing number",
      JSON.stringify({ ...recording, hands: [{ x: null, y: 0, down: true }] }),
    ],
  ])("reject %s", (_name, text) => {
    expect(() => parseRecording(text)).toThrow("This file isn't a saved pour.");
  });

  // From about step 395 the wobbly hand trembles. v6 took that for the final
  // pull and cut the milk, which was a fault, so only the part before must match.
  it.each([
    ["scripted.json", Infinity],
    ["wobbly.json", 390],
  ])("fixture matches v6: %s", (file, steps) => {
    const saved = parseRecording(readFileSync(join(FIXTURES, file), "utf8"));
    expectSameAsV6(saved.hands.slice(0, steps), saved.params);
  });
});

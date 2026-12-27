import {
  DEFAULT_STREAM_PARAMS,
  STEP_SECONDS,
  type HandInput,
  type StreamParams,
} from "./stream";

/** A saved pour: where the hand was at every step, and the settings it used. */
export interface PourRecording {
  /** Format version. */
  version: 1;
  /** A short name to tell pours apart. */
  name: string;
  /** The settings in use when the pour was made. */
  params: StreamParams;
  /** One hand position per step. */
  hands: HandInput[];
}

// The scripted rosetta. Times are in seconds, distances in cup radii and swing
// rates in swings per second.
const FILL_TIME = 2.6;
const FILL_Y = -0.2;
const BASE_TIME = 3.5;
const BASE_SWING = 0.28;
const BASE_RATE = 1.3;
const BASE_END_Y = -0.05;
const CLIMB_TIME = 2.6;
const CLIMB_SWING = 0.17;
const CLIMB_END_SCALE = 0.4;
const CLIMB_RATE = 1.8;
const TOP_Y = 0.66;
const PAUSE_TIME = 0.9;
const PULL_TIME = 0.7;
const PULL_END_Y = -0.8;
/** A full turn, rounded as in v6 so the pour is identical to it. */
const TURN = 6.2832;

/**
 * The pour behind "Pour for me": fill the cup, swing wide and low, climb with
 * smaller swings, hold still, then pull down through the center.
 * @returns One hand position per step.
 */
export function scriptedRosetta(): HandInput[] {
  const hands: HandInput[] = [];
  const add = (x: number, y: number) => hands.push({ x, y, down: true });
  let phase = 0;

  for (let t = 0; t < FILL_TIME; t += STEP_SECONDS) add(0, FILL_Y);
  for (let t = 0; t < BASE_TIME; t += STEP_SECONDS) {
    phase += STEP_SECONDS * BASE_RATE * TURN;
    add(
      BASE_SWING * Math.min(1, t * 2) * Math.sin(phase),
      FILL_Y + ((BASE_END_Y - FILL_Y) * t) / BASE_TIME,
    );
  }
  for (let t = 0; t < CLIMB_TIME; t += STEP_SECONDS) {
    const progress = t / CLIMB_TIME;
    const blend = Math.min(1, progress * 5);
    const swing =
      (1 - blend) * BASE_SWING +
      blend * CLIMB_SWING * (1 - (1 - CLIMB_END_SCALE) * progress);
    phase += STEP_SECONDS * CLIMB_RATE * TURN;
    add(swing * Math.sin(phase), BASE_END_Y + (TOP_Y - BASE_END_Y) * progress);
  }
  for (let t = 0; t < PAUSE_TIME; t += STEP_SECONDS) add(0, TOP_Y);
  for (let t = 0; t < PULL_TIME; t += STEP_SECONDS) {
    add(0, TOP_Y + ((PULL_END_Y - TOP_Y) * t) / PULL_TIME);
  }
  return hands;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isHand(value: unknown): value is HandInput {
  return (
    isRecord(value) &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y) &&
    typeof value.down === "boolean"
  );
}

function isStreamParams(value: unknown): value is StreamParams {
  return (
    isRecord(value) &&
    Object.keys(DEFAULT_STREAM_PARAMS).every((key) =>
      Number.isFinite(value[key]),
    )
  );
}

function isRecording(value: unknown): value is PourRecording {
  return (
    isRecord(value) &&
    value.version === 1 &&
    typeof value.name === "string" &&
    isStreamParams(value.params) &&
    Array.isArray(value.hands) &&
    value.hands.every(isHand)
  );
}

/**
 * Reads a saved pour.
 * @param json - The contents of a saved file.
 * @returns The pour.
 * @throws Error if the text is not a saved pour.
 */
export function parseRecording(json: string): PourRecording {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    value = null;
  }
  if (!isRecording(value)) throw new Error("This file isn't a saved pour.");
  return value;
}

/**
 * Turns a pour into text for saving, with one step per line.
 * @param recording - The pour to save.
 * @returns JSON that {@link parseRecording} reads back exactly.
 */
export function serializeRecording({ hands, ...rest }: PourRecording): string {
  const head = JSON.stringify(rest, null, 2).slice(0, -2);
  const steps = hands.map((hand) => `    ${JSON.stringify(hand)}`).join(",\n");
  return `${head},\n  "hands": [\n${steps}\n  ]\n}\n`;
}

import { DEFAULT_STREAM_PARAMS, type StreamParams } from "./stream";

/** What the visitor can set, in the article's words. */
export interface PourSettings {
  /** How much milk pours. */
  flowRate: number;
  /** How hard the stream pushes the coffee around. */
  pourSpeed: number;
  /** Milk temperature in °C (a teaching analogy, see {@link toStreamParams}). */
  milkTemperature: number;
  /** How strongly the tan lines show inside the leaves. */
  leafLines: number;
  /** How deep the final pull cuts into the heart. */
  heartSplit: number;
}

/** The temperature at which milk moves exactly as it does in v6. */
const NEUTRAL_TEMPERATURE = 60;
/** Cooling the milk by this many degrees makes it settle twice as fast. */
const DEGREES_PER_DOUBLING = 10;

/** The settings approved by feel in v6. */
export const DEFAULT_POUR_SETTINGS: PourSettings = {
  flowRate: DEFAULT_STREAM_PARAMS.flow,
  pourSpeed: DEFAULT_STREAM_PARAMS.push,
  milkTemperature: NEUTRAL_TEMPERATURE,
  leafLines: DEFAULT_STREAM_PARAMS.shade,
  heartSplit: DEFAULT_STREAM_PARAMS.split,
};

/** Metadata describing one slider control, keyed by `K`. */
export interface ControlSpec<K extends string = string> {
  /** The settings key this control edits. */
  key: K;
  /** Visible label. */
  label: string;
  /** Min slider value. */
  min: number;
  /** Max slider value. */
  max: number;
  /** Slider step. */
  step: number;
  /** Unit shown after the value, if it has one. */
  unit?: string;
  /** Short hint shown under the label. */
  hint: string;
}

/** The main sliders. */
export const POUR_SPECS: ControlSpec<keyof PourSettings>[] = [
  {
    key: "flowRate",
    label: "Flow rate",
    // Outside this range the scripted pour raises no foam, or fills the cup
    // before its final pull.
    min: 0.1,
    max: 0.3,
    step: 0.01,
    hint: "How much milk pours at once",
  },
  {
    key: "pourSpeed",
    label: "Pour speed",
    min: 0,
    max: 30,
    step: 0.5,
    hint: "How hard the stream pushes the coffee around",
  },
  {
    key: "milkTemperature",
    label: "Milk temperature",
    min: 50,
    max: 70,
    step: 1,
    unit: "°C",
    hint: "Here, cooler milk acts thicker and settles fast; warmer milk is looser",
  },
];

/** Finer controls, shown in a collapsible group. */
export const FINE_TUNE_SPECS: ControlSpec<keyof PourSettings>[] = [
  {
    key: "leafLines",
    label: "Leaf lines",
    min: 0,
    max: 2,
    step: 0.05,
    hint: "How strongly the tan lines show inside the leaves",
  },
  {
    key: "heartSplit",
    label: "Heart split",
    min: 0,
    max: 3,
    step: 0.1,
    hint: "How deep the final pull cuts into the heart",
  },
];

const RANGES = new Map(
  [...POUR_SPECS, ...FINE_TUNE_SPECS].map((spec) => [spec.key, spec]),
);

/**
 * Turns the visitor's settings into the values the pour runs on. Everything
 * without a slider keeps its v6 value.
 *
 * Milk temperature is a teaching analogy, not a measurement: cooler milk is
 * treated as thicker, so motion settles sooner.
 * @param settings - The slider values.
 * @returns The full set of pour values, kept inside the slider ranges.
 */
export function toStreamParams(settings: PourSettings): StreamParams {
  const inRange = (key: keyof PourSettings) => {
    const { min = -Infinity, max = Infinity } = RANGES.get(key) ?? {};
    return Math.min(max, Math.max(min, settings[key]));
  };
  const cooling = NEUTRAL_TEMPERATURE - inRange("milkTemperature");
  return {
    ...DEFAULT_STREAM_PARAMS,
    flow: inRange("flowRate"),
    push: inRange("pourSpeed"),
    drag: DEFAULT_STREAM_PARAMS.drag * 2 ** (cooling / DEGREES_PER_DOUBLING),
    shade: inRange("leafLines"),
    split: inRange("heartSplit"),
  };
}

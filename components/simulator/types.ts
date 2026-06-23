import { DEFAULT_SIM_CONFIG } from "./fluid-engine";

/**
 * The five pour parameters the article promises the reader can set, expressed
 * in the article's own vocabulary and intuitive units. These do not map 1:1
 * onto {@link SimConfig}; {@link deriveSimConfig} translates them into the
 * underlying engine knobs (some article params feed more than one knob).
 */
export interface PourParams {
  /** Pour height: 0 = low/visible "draw", 1 = high/invisible "fill". */
  pourHeight: number;
  /** Pour speed: injection velocity of the stream (engine `SPLAT_FORCE`). */
  pourSpeed: number;
  /** Pour angle: cup tilt in degrees (0 = level, sign = lean direction). */
  pourAngle: number;
  /** Flow rate: how much milk pours at once (engine `SPLAT_RADIUS`). */
  flowRate: number;
  /** Milk temperature in °C (drives a viscosity analogy — see {@link deriveSimConfig}). */
  milkTemperature: number;
}

/** Default pour values, anchored to the tuned PourMyFriends config. */
export const DEFAULT_POUR_PARAMS: PourParams = {
  pourHeight: DEFAULT_SIM_CONFIG.PITCHER_HEIGHT,
  pourSpeed: DEFAULT_SIM_CONFIG.SPLAT_FORCE,
  pourAngle: 0,
  flowRate: DEFAULT_SIM_CONFIG.SPLAT_RADIUS,
  milkTemperature: 55,
};

/**
 * Secondary "appearance" controls that still map 1:1 onto {@link SimConfig}.
 * These are tucked behind a collapsible group so the five pour parameters lead.
 */
export interface AppearanceParams {
  /** Swirl (vorticity confinement). */
  CURL: number;
  /** Edge definition (valley/petal darkening). */
  VALLEY_STRENGTH: number;
  /** Foam absorption in the milk composite. */
  FOAM_ABSORPTION: number;
  /** Milk shine (specular intensity). */
  MILK_SPECULAR: number;
}

/** Default appearance values, taken from the PourMyFriends config. */
export const DEFAULT_APPEARANCE_PARAMS: AppearanceParams = {
  CURL: DEFAULT_SIM_CONFIG.CURL,
  VALLEY_STRENGTH: DEFAULT_SIM_CONFIG.VALLEY_STRENGTH,
  FOAM_ABSORPTION: DEFAULT_SIM_CONFIG.FOAM_ABSORPTION,
  MILK_SPECULAR: DEFAULT_SIM_CONFIG.MILK_SPECULAR,
};

/** Metadata describing one slider control, keyed by `K`. */
export interface ControlSpec<K extends string = string> {
  /** The params key this control edits. */
  key: K;
  /** Visible label. */
  label: string;
  /** Min slider value. */
  min: number;
  /** Max slider value. */
  max: number;
  /** Slider step. */
  step: number;
  /** Short hint shown under the label. */
  hint: string;
}

/**
 * The five headline pour controls, in the article's vocabulary. Hints tie each
 * knob back to the concepts the surrounding copy teaches.
 */
export const POUR_SPECS: ControlSpec<keyof PourParams>[] = [
  {
    key: "pourHeight",
    label: "Pour height",
    min: 0,
    max: 1,
    step: 0.05,
    hint: "Low draws a pattern on top; high sinks in and fills the cup",
  },
  {
    key: "pourSpeed",
    label: "Pour speed",
    min: 50,
    max: 500,
    step: 10,
    hint: "How fast the stream hits — tiny changes here send the pattern in wildly different directions",
  },
  {
    key: "pourAngle",
    label: "Pour angle",
    min: -20,
    max: 20,
    step: 1,
    hint: "Tilt of the cup — the pattern leans the way you lean",
  },
  {
    key: "flowRate",
    label: "Flow rate",
    min: 0.5,
    max: 10,
    step: 0.1,
    hint: "How much milk pours at once — a thin stream layers, a thick one mixes",
  },
  {
    key: "milkTemperature",
    label: "Milk temperature",
    min: 50,
    max: 70,
    step: 1,
    hint: "Cooler milk is thicker and sluggish; warmer milk is looser and spreads",
  },
];

/** The secondary appearance controls, shown in a collapsible group. */
export const APPEARANCE_SPECS: ControlSpec<keyof AppearanceParams>[] = [
  {
    key: "CURL",
    label: "Swirl",
    min: 0,
    max: 10,
    step: 0.5,
    hint: "Extra curl in the flow",
  },
  {
    key: "VALLEY_STRENGTH",
    label: "Edge definition",
    min: 0,
    max: 1,
    step: 0.05,
    hint: "Crispness of the rosetta petals",
  },
  {
    key: "FOAM_ABSORPTION",
    label: "Foam",
    min: 0,
    max: 2,
    step: 0.1,
    hint: "How opaque the milk foam reads",
  },
  {
    key: "MILK_SPECULAR",
    label: "Milk shine",
    min: 0,
    max: 0.6,
    step: 0.02,
    hint: "Wet-foam highlight",
  },
];

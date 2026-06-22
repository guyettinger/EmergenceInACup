import { DEFAULT_SIM_CONFIG } from "./fluid-engine";

/**
 * The subset of PourMyFriends simulation settings exposed as user controls.
 * Keys match {@link SimConfig} exactly so they can be applied straight onto the
 * live config object the engine reads.
 */
export interface SimulatorParams {
  /** Pitcher height: 0 = low/visible "draw", 1 = high/invisible "fill". */
  PITCHER_HEIGHT: number;
  /** Pour width (splat radius). */
  SPLAT_RADIUS: number;
  /** Pour force (stream strength). */
  SPLAT_FORCE: number;
  /** Flow decay (velocity dissipation). */
  VELOCITY_DISSIPATION: number;
  /** Swirl (vorticity confinement). */
  CURL: number;
  /** Edge definition (valley/petal darkening). */
  VALLEY_STRENGTH: number;
  /** Foam absorption in the milk composite. */
  FOAM_ABSORPTION: number;
  /** Milk shine (specular intensity). */
  MILK_SPECULAR: number;
}

/** Default control values, taken from the PourMyFriends config. */
export const DEFAULT_PARAMS: SimulatorParams = {
  PITCHER_HEIGHT: DEFAULT_SIM_CONFIG.PITCHER_HEIGHT,
  SPLAT_RADIUS: DEFAULT_SIM_CONFIG.SPLAT_RADIUS,
  SPLAT_FORCE: DEFAULT_SIM_CONFIG.SPLAT_FORCE,
  VELOCITY_DISSIPATION: DEFAULT_SIM_CONFIG.VELOCITY_DISSIPATION,
  CURL: DEFAULT_SIM_CONFIG.CURL,
  VALLEY_STRENGTH: DEFAULT_SIM_CONFIG.VALLEY_STRENGTH,
  FOAM_ABSORPTION: DEFAULT_SIM_CONFIG.FOAM_ABSORPTION,
  MILK_SPECULAR: DEFAULT_SIM_CONFIG.MILK_SPECULAR,
};

/** Metadata describing one slider control. */
export interface ControlSpec {
  /** The {@link SimulatorParams} key this control edits. */
  key: keyof SimulatorParams;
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
 * Ordered controls rendered in the simulator panel. Labels, ranges, and steps
 * mirror the PourMyFriends settings the values map to.
 */
export const CONTROL_SPECS: ControlSpec[] = [
  { key: "PITCHER_HEIGHT", label: "Pour height", min: 0, max: 1, step: 0.05, hint: "Low draws a pattern; high fills the cup" },
  { key: "SPLAT_RADIUS", label: "Pour width", min: 0.5, max: 10, step: 0.1, hint: "Thickness of the milk stream" },
  { key: "SPLAT_FORCE", label: "Pour force", min: 50, max: 500, step: 10, hint: "How hard the stream pushes the crema" },
  { key: "VELOCITY_DISSIPATION", label: "Flow decay", min: 0, max: 2, step: 0.1, hint: "How quickly the swirling settles" },
  { key: "CURL", label: "Swirl", min: 0, max: 10, step: 0.5, hint: "Extra curl in the flow" },
  { key: "VALLEY_STRENGTH", label: "Edge definition", min: 0, max: 1, step: 0.05, hint: "Crispness of the rosetta petals" },
  { key: "FOAM_ABSORPTION", label: "Foam", min: 0, max: 2, step: 0.1, hint: "How opaque the milk foam reads" },
  { key: "MILK_SPECULAR", label: "Milk shine", min: 0, max: 0.6, step: 0.02, hint: "Wet-foam highlight" },
];

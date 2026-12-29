"use client";

import {
  FINE_TUNE_SPECS,
  POUR_SPECS,
  type ControlSpec,
  type PourSettings,
} from "./types";

/**
 * Props for the {@link SimulatorControls} component.
 */
interface SimulatorControlsProps {
  /** Current slider values. */
  settings: PourSettings;
  /** Called when a slider changes. */
  onChange: (key: keyof PourSettings, value: number) => void;
}

/**
 * Formats a control value for display, with decimals inferred from the step
 * and the unit after it.
 * @param spec - The control spec (for step + range).
 * @param value - The numeric value.
 * @returns A short display string.
 */
function formatValue(spec: ControlSpec, value: number): string {
  const decimals = spec.step < 1 ? (spec.step < 0.1 ? 2 : 1) : 0;
  const number = value.toFixed(decimals);
  return spec.unit ? `${number} ${spec.unit}` : number;
}

/** Props for {@link Slider}. */
interface SliderProps<K extends string> {
  /** The control spec to render. */
  spec: ControlSpec<K>;
  /** Current value. */
  value: number;
  /** Called when the value changes. */
  onChange: (key: K, value: number) => void;
}

/** One labelled, keyboard-accessible range input with a live readout and hint. */
function Slider<K extends string>({ spec, value, onChange }: SliderProps<K>) {
  const id = `sim-${spec.key}`;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-espresso-ink text-sm font-medium">
          {spec.label}
        </label>
        <span className="text-crema text-xs font-semibold tabular-nums">
          {formatValue(spec, value)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={spec.min}
        max={spec.max}
        step={spec.step}
        value={value}
        onChange={(e) => onChange(spec.key, Number(e.target.value))}
        className="bg-foam accent-crema mt-1.5 h-2 w-full cursor-pointer appearance-none rounded-full"
        aria-valuetext={formatValue(spec, value)}
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="text-muted mt-1 text-xs">
        {spec.hint}
      </p>
    </div>
  );
}

/**
 * The slider panel for the latte simulator. The three main controls lead, and
 * the finer ones sit in a collapsible group. Each is a native range input.
 */
export function SimulatorControls({
  settings,
  onChange,
}: SimulatorControlsProps) {
  const slider = (spec: ControlSpec<keyof PourSettings>) => (
    <Slider
      key={spec.key}
      spec={spec}
      value={settings[spec.key]}
      onChange={onChange}
    />
  );
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-1">
        {POUR_SPECS.map(slider)}
      </div>

      <details className="border-foam bg-cream/40 rounded-xl border px-4 py-3">
        <summary className="text-espresso-ink marker:text-crema cursor-pointer text-sm font-medium">
          Fine-tune
        </summary>
        <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-1">
          {FINE_TUNE_SPECS.map(slider)}
        </div>
      </details>
    </div>
  );
}

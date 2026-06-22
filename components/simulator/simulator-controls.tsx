"use client";

import {
  APPEARANCE_SPECS,
  POUR_SPECS,
  type AppearanceParams,
  type ControlSpec,
  type PourParams,
} from "./types";

/**
 * Props for the {@link SimulatorControls} component.
 */
interface SimulatorControlsProps {
  /** Current pour parameter values. */
  pour: PourParams;
  /** Current appearance parameter values. */
  appearance: AppearanceParams;
  /** Called when a pour control changes. */
  onPourChange: (key: keyof PourParams, value: number) => void;
  /** Called when an appearance control changes. */
  onAppearanceChange: (key: keyof AppearanceParams, value: number) => void;
}

/**
 * Formats a control value for display, with decimals inferred from the step.
 * @param spec - The control spec (for step + range).
 * @param value - The numeric value.
 * @returns A short display string.
 */
function formatValue(spec: ControlSpec, value: number): string {
  const decimals = spec.step < 1 ? (spec.step < 0.1 ? 2 : 1) : 0;
  return value.toFixed(decimals);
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
        <label htmlFor={id} className="text-sm font-medium text-espresso-ink">
          {spec.label}
        </label>
        <span className="text-xs font-semibold text-crema tabular-nums">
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
        className="mt-1.5 h-2 w-full cursor-pointer appearance-none rounded-full bg-foam accent-crema"
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
        {spec.hint}
      </p>
    </div>
  );
}

/**
 * The discoverable slider panel for the latte simulator. The five named pour
 * parameters lead; the secondary appearance controls live in a collapsible
 * group so the panel stays focused. Each control is a native range input.
 */
export function SimulatorControls({
  pour,
  appearance,
  onPourChange,
  onAppearanceChange,
}: SimulatorControlsProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        {POUR_SPECS.map((spec) => (
          <Slider
            key={spec.key}
            spec={spec}
            value={pour[spec.key]}
            onChange={onPourChange}
          />
        ))}
      </div>

      <details className="rounded-xl border border-foam bg-cream/40 px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-espresso-ink marker:text-crema">
          Appearance
        </summary>
        <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          {APPEARANCE_SPECS.map((spec) => (
            <Slider
              key={spec.key}
              spec={spec}
              value={appearance[spec.key]}
              onChange={onAppearanceChange}
            />
          ))}
        </div>
      </details>
    </div>
  );
}

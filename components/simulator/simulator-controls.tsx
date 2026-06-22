"use client";

import { CONTROL_SPECS, type ControlSpec, type SimulatorParams } from "./types";

/**
 * Props for the {@link SimulatorControls} component.
 */
interface SimulatorControlsProps {
  /** Current control values. */
  params: SimulatorParams;
  /** Called when a control changes. */
  onChange: (key: keyof SimulatorParams, value: number) => void;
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

/**
 * The discoverable slider panel for the latte simulator. Each control is a
 * labelled native range input (keyboard-accessible) with a live value readout.
 */
export function SimulatorControls({ params, onChange }: SimulatorControlsProps) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
      {CONTROL_SPECS.map((spec) => {
        const id = `sim-${spec.key}`;
        return (
          <div key={spec.key}>
            <div className="flex items-baseline justify-between">
              <label htmlFor={id} className="text-sm font-medium text-espresso-ink">
                {spec.label}
              </label>
              <span className="text-xs font-semibold text-crema tabular-nums">
                {formatValue(spec, params[spec.key])}
              </span>
            </div>
            <input
              id={id}
              type="range"
              min={spec.min}
              max={spec.max}
              step={spec.step}
              value={params[spec.key]}
              onChange={(e) => onChange(spec.key, Number(e.target.value))}
              className="mt-1.5 h-2 w-full cursor-pointer appearance-none rounded-full bg-foam accent-crema"
              aria-describedby={`${id}-hint`}
            />
            <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
              {spec.hint}
            </p>
          </div>
        );
      })}
    </div>
  );
}

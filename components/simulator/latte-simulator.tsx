"use client";

import { useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";
import { SimulatorControls } from "./simulator-controls";
import { SimulatorFallback } from "./simulator-fallback";
import { useFluidSimulator } from "./use-fluid-simulator";
import {
  DEFAULT_APPEARANCE_PARAMS,
  DEFAULT_POUR_PARAMS,
  type AppearanceParams,
  type PourParams,
} from "./types";

/**
 * The Section 5 payoff: an interactive WebGL latte-pour simulator. Manages the
 * control state, drives the fluid engine via {@link useFluidSimulator}, and
 * degrades gracefully to a static fallback when WebGL2 is unavailable or the
 * user prefers reduced motion. Pours a demo on load (no setup required).
 */
export function LatteSimulator() {
  const reduced = usePrefersReducedMotion();
  const [pour, setPour] = useState<PourParams>(DEFAULT_POUR_PARAMS);
  const [appearance, setAppearance] = useState<AppearanceParams>(
    DEFAULT_APPEARANCE_PARAMS,
  );

  const { canvasRef, supported, pourDemo, reset } = useFluidSimulator({
    pour,
    appearance,
    enabled: !reduced,
  });

  const showFallback = reduced || !supported;
  const fallbackReason = reduced
    ? "Showing a still latte because your device prefers reduced motion."
    : "Your browser doesn't support WebGL2 — here's a still latte instead.";

  return (
    <div className="grid gap-6 rounded-3xl border border-foam bg-milk p-5 shadow-sm sm:p-6 lg:grid-cols-[1fr_320px]">
      <div className="relative">
        {showFallback ? (
          <SimulatorFallback reason={fallbackReason} />
        ) : (
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-foam bg-espresso">
            <canvas
              ref={canvasRef}
              className="absolute inset-0 h-full w-full touch-none"
              aria-label="Interactive latte pour simulator. Drag on the cup to pour milk and watch patterns emerge."
              role="img"
            />
            <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-espresso/70 px-3 py-1 text-xs text-foam">
              Drag on the cup to pour
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-5">
        <SimulatorControls
          pour={pour}
          appearance={appearance}
          onPourChange={(key, value) =>
            setPour((prev) => ({ ...prev, [key]: value }))
          }
          onAppearanceChange={(key, value) =>
            setAppearance((prev) => ({ ...prev, [key]: value }))
          }
        />
        {!showFallback ? (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={pourDemo}
              className="flex-1 rounded-full bg-crema px-4 py-2 text-sm font-semibold text-milk transition-colors hover:bg-crema-deep"
            >
              Pour for me
            </button>
            <button
              type="button"
              onClick={reset}
              className="flex-1 rounded-full border border-foam px-4 py-2 text-sm font-semibold text-espresso-ink transition-colors hover:bg-foam/50"
            >
              Reset cup
            </button>
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => {
            setPour(DEFAULT_POUR_PARAMS);
            setAppearance(DEFAULT_APPEARANCE_PARAMS);
          }}
          className="text-sm font-medium text-muted underline underline-offset-2 hover:text-crema"
        >
          Reset controls to defaults
        </button>
      </div>
    </div>
  );
}

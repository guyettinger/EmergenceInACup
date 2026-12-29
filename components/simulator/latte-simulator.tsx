"use client";

import { useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";
import { Button } from "@/components/ui/button";
import { PourStatusLine } from "./pour-status";
import { SimulatorControls } from "./simulator-controls";
import { SimulatorFallback } from "./simulator-fallback";
import { DEFAULT_POUR_SETTINGS, type PourSettings } from "./types";
import { usePourSimulator } from "./use-pour-simulator";

/**
 * The Section 5 payoff: a cup the visitor pours into. Pours a rosetta by itself
 * when it first comes on screen, and shows a still latte when the browser can't
 * run it or the visitor prefers reduced motion.
 */
export function LatteSimulator() {
  const reduced = usePrefersReducedMotion();
  const [settings, setSettings] = useState<PourSettings>(DEFAULT_POUR_SETTINGS);

  const {
    canvasRef,
    fullnessRef,
    supported,
    status,
    pouring,
    canReplay,
    pourDemo,
    replay,
    reset,
  } = usePourSimulator({ settings, enabled: !reduced });

  const showFallback = reduced || !supported;
  const fallbackReason = reduced
    ? "Pouring is off because your device prefers reduced motion. Here's a still latte instead."
    : "Pouring is off because your browser doesn't support the graphics it needs. Here's a still latte instead.";

  if (showFallback) {
    return (
      <div className="border-foam bg-milk rounded-3xl border p-5 shadow-md sm:p-6">
        <div className="mx-auto max-w-xl">
          <SimulatorFallback reason={fallbackReason} />
        </div>
      </div>
    );
  }

  const cupIsFull = status === "Cup is full";

  return (
    <div className="border-foam bg-milk grid gap-6 rounded-3xl border p-5 shadow-md sm:p-6 lg:grid-cols-[1fr_320px]">
      <div>
        <div className="border-foam bg-espresso relative aspect-square w-full overflow-hidden rounded-2xl border select-none [-webkit-touch-callout:none]">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
            aria-label="Latte cup. Click to start and stop pouring milk, or touch and hold. Or use Pour for me."
            role="img"
          />
          <p className="bg-espresso/70 text-foam pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs whitespace-nowrap">
            {cupIsFull ? (
              "Reset the cup to pour again"
            ) : (
              <>
                <span className="pointer-coarse:hidden">
                  {pouring ? "Click to stop" : "Click to pour, then swing"}
                </span>
                <span className="hidden pointer-coarse:inline">
                  Touch and hold to pour
                </span>
              </>
            )}
          </p>
        </div>
        <PourStatusLine status={status} fullnessRef={fullnessRef} />
      </div>

      <div className="flex flex-col gap-5">
        <SimulatorControls
          settings={settings}
          onChange={(key, value) =>
            setSettings((prev) => ({ ...prev, [key]: value }))
          }
        />
        <div className="grid grid-cols-2 gap-3">
          <Button size="md" onClick={pourDemo}>
            Pour for me
          </Button>
          <Button variant="secondary" size="md" onClick={reset}>
            Reset cup
          </Button>
          <Button
            variant="secondary"
            size="md"
            className="col-span-2 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={replay}
            disabled={!canReplay}
          >
            Replay my pour
          </Button>
        </div>
        <button
          type="button"
          onClick={() => setSettings(DEFAULT_POUR_SETTINGS)}
          className="text-muted hover:text-crema text-sm font-medium underline underline-offset-2"
        >
          Reset controls to defaults
        </button>
      </div>
    </div>
  );
}

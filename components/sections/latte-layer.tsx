import type { ReactNode } from "react";
import {
  LatteBubbles,
  type LayerName,
} from "@/components/sections/latte-bubbles";
import { cn } from "@/lib/utils";

/** Maps each layer to its (statically referenced) band-background class. */
const LAYER_BG: Record<LayerName, string> = {
  foam: "layer-foam",
  milk: "layer-milk",
  "milk-2": "layer-milk-2",
  crema: "layer-crema",
  "crema-2": "layer-crema-2",
  espresso: "layer-espresso",
};

/**
 * Props for {@link LatteLayer}.
 */
interface LatteLayerProps {
  /** Which latte layer this band represents (sets tint + bubble colour). */
  layer: LayerName;
  /** The section rendered above the band background. */
  children: ReactNode;
}

/**
 * A full-bleed "latte layer" band: a subtly tinted background with an ambient
 * micro-bubble field behind the section content. Wrapping a section here keeps
 * the section component itself unchanged — the band colour and animation are
 * purely presentational scaffolding. Layers run foam → espresso as the reader
 * descends the page, giving each section its own readable, distinct surface.
 */
export function LatteLayer({ layer, children }: LatteLayerProps) {
  return (
    <div className={cn("relative isolate", LAYER_BG[layer])}>
      <LatteBubbles layer={layer} />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

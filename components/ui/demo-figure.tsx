import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Props for the {@link DemoFigure} component.
 */
interface DemoFigureProps {
  /** The visual itself — a `<canvas>`, SVG, or illustration. */
  children: ReactNode;
  /** Caption content shown beneath the visual. */
  caption: ReactNode;
  /** Optional layout classes for the `<figcaption>` (e.g. `flex`, `space-y-3`). */
  captionClassName?: string;
}

/**
 * The shared card chrome for the Sections 1–4 teaching demos: a rounded, foam-
 * bordered milk surface wrapping a visual and its caption. Keeps every demo
 * visually consistent so the figure styling lives in one place.
 */
export function DemoFigure({
  children,
  caption,
  captionClassName,
}: DemoFigureProps) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-foam bg-milk shadow-sm">
      {children}
      <figcaption
        className={cn("border-t border-foam px-4 py-3", captionClassName)}
      >
        {caption}
      </figcaption>
    </figure>
  );
}

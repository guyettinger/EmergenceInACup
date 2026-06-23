"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";
import { useInView } from "@/lib/hooks/use-in-view";

/**
 * Which latte layer a band represents — sets the bubble tint so the foam reads
 * against its band. Mirrors the keys used by {@link LatteLayer}.
 */
export type LayerName =
  | "foam"
  | "milk"
  | "milk-2"
  | "crema"
  | "crema-2"
  | "espresso";

/**
 * One ambient micro-bubble drifting up through a band. Positions are in CSS
 * pixels relative to the band; `phase`/`wobble` give each a gentle, independent
 * horizontal sway so the field never looks like a rigid grid.
 */
interface Bubble {
  x: number;
  y: number;
  r: number;
  /** Upward speed in px/frame. */
  speed: number;
  /** Base opacity, kept low so the field stays subtle. */
  alpha: number;
  /** Current phase of the horizontal wobble. */
  phase: number;
  /** Horizontal sway amplitude in px. */
  wobble: number;
}

/** Bubble fill per layer — each a touch lighter/warmer than its band so the
 * foam is visible without breaking the "subtle" bar. */
const BUBBLE_TINT: Record<LayerName, string> = {
  foam: "#ffffff",
  milk: "#fffaf3",
  "milk-2": "#fdf6ec",
  crema: "#fcf3e4",
  "crema-2": "#fbf0dd",
  espresso: "#fbeed7",
};

/** Soft warm ring drawn around each bubble (derived from --color-crema) so the
 * foam reads as a defined bubble edge on the light bands rather than a faint
 * blob. Kept low-alpha to stay subtle. */
const BUBBLE_RING = "122, 74, 36";

/** Roughly one bubble per this many CSS px² of band area. */
const AREA_PER_BUBBLE = 26000;
/** Upper bound on bubbles per band, regardless of how tall it is. */
const MAX_BUBBLES = 24;

/**
 * Builds a fresh field of bubbles sized to the band.
 * @param width - Band width in CSS pixels.
 * @param height - Band height in CSS pixels.
 * @returns A new array of bubbles scattered across the band.
 */
function seedBubbles(width: number, height: number): Bubble[] {
  const count = Math.min(
    MAX_BUBBLES,
    Math.max(6, Math.round((width * height) / AREA_PER_BUBBLE)),
  );
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 3 + Math.random() * 7,
    speed: 0.08 + Math.random() * 0.22,
    alpha: 0.3 + Math.random() * 0.35,
    phase: Math.random() * Math.PI * 2,
    wobble: 4 + Math.random() * 10,
  }));
}

/**
 * Draws the bubble field. Each bubble is a soft disc with a small off-centre
 * specular highlight so it reads as foam rather than a flat dot.
 * @param ctx - The 2D rendering context.
 * @param bubbles - Bubbles to draw.
 * @param width - Band width in CSS pixels.
 * @param height - Band height in CSS pixels.
 * @param tint - Bubble fill colour for this layer.
 */
function draw(
  ctx: CanvasRenderingContext2D,
  bubbles: Bubble[],
  width: number,
  height: number,
  tint: string,
): void {
  ctx.clearRect(0, 0, width, height);
  for (const b of bubbles) {
    const sway = Math.sin(b.phase) * b.wobble;
    const cx = b.x + sway;
    // Light fill so the bubble has body.
    ctx.beginPath();
    ctx.arc(cx, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = tint;
    ctx.globalAlpha = b.alpha;
    ctx.fill();
    // Warm ring — the defined bubble edge that makes it read on light bands.
    ctx.beginPath();
    ctx.arc(cx, b.y, b.r, 0, Math.PI * 2);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = `rgba(${BUBBLE_RING}, ${(b.alpha * 0.7).toFixed(3)})`;
    ctx.globalAlpha = 1;
    ctx.stroke();
    // Bright specular highlight, up-left, for a foam-like sheen.
    ctx.beginPath();
    ctx.arc(cx - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = Math.min(1, b.alpha + 0.2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Advances every bubble one frame: drift upward, sway, and respawn at the
 * bottom once a bubble rises off the top.
 * @param bubbles - The bubbles to advance (mutated in place).
 * @param width - Band width in CSS pixels.
 * @param height - Band height in CSS pixels.
 */
function step(bubbles: Bubble[], width: number, height: number): void {
  for (const b of bubbles) {
    b.y -= b.speed;
    b.phase += 0.01 + b.speed * 0.02;
    if (b.y + b.r < 0) {
      b.y = height + b.r;
      b.x = Math.random() * width;
    }
  }
}

/**
 * Props for {@link LatteBubbles}.
 */
interface LatteBubblesProps {
  /** Which layer's tint to use for the bubbles. */
  layer: LayerName;
}

/**
 * A subtle, ambient field of foam micro-bubbles drifting upward behind a
 * section band — the visual through-line tying every section to the latte
 * theme. Purely decorative: it fills its positioned parent, never intercepts
 * input, and is hidden from assistive tech. The RAF loop runs only while the
 * band is on screen, and reduced-motion users get a single static frame.
 */
export function LatteBubbles({ layer }: LatteBubblesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubblesRef = useRef<Bubble[]>([]);
  const rafRef = useRef<number>(0);
  const reduced = usePrefersReducedMotion();
  const inView = useInView(canvasRef, { once: false });

  const sizeOf = useCallback((canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width: rect.width, height: rect.height };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dims = sizeOf(canvas);
    bubblesRef.current = seedBubbles(dims.width, dims.height);
    const tint = BUBBLE_TINT[layer];

    // Re-fit on resize (band height changes with content reflow / breakpoints).
    const observer = new ResizeObserver(() => {
      dims = sizeOf(canvas);
      bubblesRef.current = seedBubbles(dims.width, dims.height);
      if (reduced || !inView) draw(ctx, bubblesRef.current, dims.width, dims.height, tint);
    });
    observer.observe(canvas);

    // Reduced motion, or off-screen: one static frame, no loop.
    if (reduced || !inView) {
      draw(ctx, bubblesRef.current, dims.width, dims.height, tint);
      return () => observer.disconnect();
    }

    const loop = () => {
      step(bubblesRef.current, dims.width, dims.height);
      draw(ctx, bubblesRef.current, dims.width, dims.height, tint);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafRef.current);
      observer.disconnect();
    };
  }, [layer, reduced, inView, sizeOf]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

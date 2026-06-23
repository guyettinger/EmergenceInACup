"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";
import { useInView } from "@/lib/hooks/use-in-view";
import { cn, resizeCanvasForDPR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DemoFigure } from "@/components/ui/demo-figure";
import { LayeredLatte } from "./layered-latte";

/**
 * How fast the espresso went in. The local rule each parcel follows is identical
 * in both cases — only the *spread of densities* the pour creates differs, which
 * is exactly the critical-injection-velocity knob from the research: pour fast
 * enough and the plunge stratifies the column into a few discrete density steps
 * (which sort into clean bands); pour slowly and the densities smear into a
 * continuous gradient (which sorts into a muddy blend).
 */
type Pour = "fast" | "slow";

/**
 * One parcel of liquid in the glass. It only follows one local rule — settle
 * toward its own density level — and pushes apart from any parcel it overlaps.
 * No parcel knows where the bands are; the bands are where they end up.
 */
interface Parcel {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Density in [0, 1]: 0 = light milk foam, 1 = heavy espresso. */
  density: number;
}

const COUNT = 1000;
/**
 * How firmly a parcel is pulled toward the height that matches its density —
 * this is the pour speed made visible. A fast pour drives the column into place
 * briskly; a slow pour lets it ooze into a languid blend, so the two pours read
 * as genuinely different speeds, not just different end states.
 */
const SETTLE_K: Record<Pour, number> = { fast: 0.007, slow: 0.0016 };
/** Velocity damping — keeps the settling calm (laminar, not turbulent). */
const DAMP = 0.9;
/** Separation push strength when two parcels overlap. */
const SEP_K = 0.6;
/** Discrete density steps a fast pour stratifies the column into. */
const LEVELS = 7;

/**
 * The band palette (heavy espresso → light foam), reused from the static
 * layered-latte illustration so the animated and reduced-motion views match.
 */
const BANDS = [
  [42, 23, 9],
  [60, 36, 18],
  [90, 58, 31],
  [122, 82, 48],
  [156, 112, 72],
  [192, 147, 106],
  [220, 187, 150],
  [239, 220, 194],
] as const;

/**
 * Maps a density in [0, 1] to a band colour (1 = darkest/heaviest).
 * @param d - Parcel density.
 * @returns A CSS `rgb(...)` string.
 */
function colorForDensity(d: number): string {
  const pos = (1 - Math.min(1, Math.max(0, d))) * (BANDS.length - 1);
  const i = Math.min(BANDS.length - 2, Math.floor(pos));
  const f = pos - i;
  const a = BANDS[i];
  const b = BANDS[i + 1];
  const r = Math.round(a[0] + (b[0] - a[0]) * f);
  const g = Math.round(a[1] + (b[1] - a[1]) * f);
  const bl = Math.round(a[2] + (b[2] - a[2]) * f);
  return `rgb(${r}, ${g}, ${bl})`;
}

/**
 * The rectangular interior of the drawn glass, in CSS pixels.
 */
interface Glass {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Computes the glass interior for a given canvas size — a centred column with a
 * little headroom top and bottom.
 * @param width - Canvas width in CSS px.
 * @param height - Canvas height in CSS px.
 * @returns The glass interior bounds.
 */
function glassOf(width: number, height: number): Glass {
  const w = Math.min(width * 0.56, 220);
  const left = (width - w) / 2;
  return { left, right: left + w, top: 18, bottom: height - 18 };
}

/**
 * Fills the glass with a fresh, chaotically mixed pour. A fast pour stratifies
 * the column into a few discrete density steps; a slow pour smears density into a
 * continuous range. Positions are random — the bands are never placed.
 * @param glass - The glass interior to fill.
 * @param pour - How fast the espresso went in.
 * @returns A new array of parcels.
 */
function seedParcels(glass: Glass, pour: Pour): Parcel[] {
  const w = glass.right - glass.left;
  const h = glass.bottom - glass.top;
  return Array.from({ length: COUNT }, () => {
    const roll = Math.random();
    const density =
      pour === "fast" ? Math.round(roll * (LEVELS - 1)) / (LEVELS - 1) : roll;
    return {
      x: glass.left + Math.random() * w,
      y: glass.top + Math.random() * h,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      r: 4 + Math.random() * 1.6,
      density,
    };
  });
}

/**
 * Keeps a parcel inside the glass interior, damping its velocity on contact with
 * any wall or the floor/surface.
 * @param p - The parcel to constrain (mutated in place).
 * @param glass - The glass interior bounds.
 */
function constrainToGlass(p: Parcel, glass: Glass): void {
  if (p.x < glass.left + p.r) {
    p.x = glass.left + p.r;
    p.vx *= -0.3;
  }
  if (p.x > glass.right - p.r) {
    p.x = glass.right - p.r;
    p.vx *= -0.3;
  }
  if (p.y < glass.top + p.r) {
    p.y = glass.top + p.r;
    p.vy *= -0.3;
  }
  if (p.y > glass.bottom - p.r) {
    p.y = glass.bottom - p.r;
    p.vy *= -0.3;
  }
}

/**
 * Advances every parcel one step using only local rules: settle toward the
 * height that matches your own density (heavy sinks, light rises) and never
 * overlap your neighbours. The bands are never assigned: each parcel just seeks
 * its density level, and because no two can overlap, they pack the glass into
 * sorted layers. (In a real glass it is lateral wall-cooling that locks the
 * sorted fluid into crisp, stable bands; here the discrete density steps from a
 * fast pour stand in for that — see the copy alongside the demo.)
 * @param parcels - Parcels to advance (mutated in place).
 * @param glass - The glass interior bounds.
 * @param settleK - How firmly parcels seek their density level (the pour speed).
 */
function step(parcels: Parcel[], glass: Glass, settleK: number): void {
  // Pairwise separation — parcels never overlap their near neighbours, which is
  // what gives each density level real thickness instead of a razor-thin line.
  for (let i = 0; i < parcels.length; i++) {
    const a = parcels[i];
    for (let j = i + 1; j < parcels.length; j++) {
      const b = parcels[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d2 = dx * dx + dy * dy;
      const min = a.r + b.r;
      if (d2 > 0 && d2 < min * min) {
        const d = Math.sqrt(d2);
        const f = (min - d) / d / min;
        a.vx += dx * f * SEP_K;
        a.vy += dy * f * SEP_K;
        b.vx -= dx * f * SEP_K;
        b.vy -= dy * f * SEP_K;
      }
    }
  }
  const span = glass.bottom - glass.top - 8;
  for (const a of parcels) {
    // The one rule: seek the height that matches your density. Heavy (density 1)
    // sinks toward the bottom; light (density 0) rises toward the top.
    const target = glass.top + 4 + a.density * span;
    a.vy += (target - a.y) * settleK;
    a.vx *= DAMP;
    a.vy *= DAMP;
    a.x += a.vx;
    a.y += a.vy;
    constrainToGlass(a, glass);
  }
}

/**
 * Draws the cream backdrop, the parcels, and the glass walls over the top.
 * @param ctx - The 2D rendering context.
 * @param parcels - Parcels to draw.
 * @param glass - The glass interior bounds.
 * @param width - Canvas width.
 * @param height - Canvas height.
 */
function draw(
  ctx: CanvasRenderingContext2D,
  parcels: Parcel[],
  glass: Glass,
  width: number,
  height: number,
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#f7efe4"; // --color-cream
  ctx.fillRect(0, 0, width, height);

  const radius = 14;
  const path = new Path2D();
  path.moveTo(glass.left, glass.top);
  path.lineTo(glass.right, glass.top);
  path.lineTo(glass.right, glass.bottom - radius);
  path.quadraticCurveTo(
    glass.right,
    glass.bottom,
    glass.right - radius,
    glass.bottom,
  );
  path.lineTo(glass.left + radius, glass.bottom);
  path.quadraticCurveTo(
    glass.left,
    glass.bottom,
    glass.left,
    glass.bottom - radius,
  );
  path.closePath();

  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = "#2a1a0e";
  ctx.fillRect(
    glass.left,
    glass.top,
    glass.right - glass.left,
    glass.bottom - glass.top,
  );
  for (const p of parcels) {
    ctx.beginPath();
    // Draw a touch larger than the physics radius so neighbouring parcels merge
    // into continuous bands rather than reading as scattered dots.
    ctx.arc(p.x, p.y, p.r * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = colorForDensity(p.density);
    ctx.fill();
  }
  ctx.restore();

  // Glass walls and rim over the top.
  ctx.strokeStyle = "#594738"; // --color-rim-shadow
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.stroke(path);
  ctx.beginPath();
  ctx.ellipse(
    (glass.left + glass.right) / 2,
    glass.top,
    (glass.right - glass.left) / 2,
    5,
    0,
    0,
    Math.PI * 2,
  );
  ctx.stroke();
}

/**
 * Interactive Canvas2D demo for the Macro section's double-diffusive convection:
 * a glass of chaotically mixed coffee and milk in which every parcel obeys one
 * local rule — settle toward your own density, gather with like neighbours — and
 * the whole column self-organizes into stable horizontal bands. A fast pour
 * stratifies into clean layers; a slow pour just blends, dramatizing the
 * critical injection velocity. "Pour" re-runs the chaos.
 */
export function LayeringDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const parcelsRef = useRef<Parcel[]>([]);
  const glassRef = useRef<Glass>({ left: 0, right: 0, top: 0, bottom: 0 });
  const rafRef = useRef<number>(0);
  const reduced = usePrefersReducedMotion();
  const inView = useInView(canvasRef);
  const [pour, setPour] = useState<Pour>("fast");
  // Bumped on every (re-)pour so the animation effect re-seeds and restarts,
  // even when the pour speed is unchanged (the "Pour again" button).
  const [runId, setRunId] = useState(0);

  const repour = useCallback((nextPour: Pour) => {
    setPour(nextPour);
    setRunId((n) => n + 1);
  }, []);

  useEffect(() => {
    if (reduced || !inView) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height, dpr } = resizeCanvasForDPR(canvas);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    glassRef.current = glassOf(width, height);
    parcelsRef.current = seedParcels(glassRef.current, pour);

    let frames = 0;
    const loop = () => {
      step(parcelsRef.current, glassRef.current, SETTLE_K[pour]);
      draw(ctx, parcelsRef.current, glassRef.current, width, height);
      frames++;
      if (frames > 1100) return;
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [inView, reduced, pour, runId]);

  if (reduced) {
    return (
      <DemoFigure
        captionClassName="text-sm text-muted"
        caption="Poured fast enough, every parcel settling to its own density stacks the glass into stable horizontal layers — double-diffusive convection."
      >
        <div className="flex justify-center py-8">
          <LayeredLatte />
        </div>
      </DemoFigure>
    );
  }

  return (
    <DemoFigure
      captionClassName="space-y-3"
      caption={
        <>
          <p className="text-muted text-sm">
            Same rule everywhere — each parcel just settles to its own density.
            Pour fast and the glass stacks itself into clean layers; pour slow
            and it blends.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="radiogroup"
              aria-label="Pour speed"
              className="border-foam inline-flex rounded-full border p-0.5"
            >
              {(["fast", "slow"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={pour === p}
                  onClick={() => {
                    setPour(p);
                    repour(p);
                  }}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm font-medium capitalize transition-colors",
                    pour === p
                      ? "bg-crema text-milk"
                      : "text-muted hover:text-espresso-ink",
                  )}
                >
                  {p} pour
                </button>
              ))}
            </div>
            <Button className="whitespace-nowrap" onClick={() => repour(pour)}>
              Pour again
            </Button>
          </div>
        </>
      }
    >
      <canvas
        ref={canvasRef}
        className="block h-[360px] w-full"
        role="img"
        aria-label="A tall glass of chaotically mixed coffee and milk. Each parcel follows one rule: settle toward the height that matches its own density, never overlapping its neighbors. With no one arranging them, the parcels self-organize from chaos into horizontal bands — dark espresso at the bottom fading to pale milk on top. Poured fast, they form clean layers; poured slowly, they blend into a muddy gradient."
      />
    </DemoFigure>
  );
}

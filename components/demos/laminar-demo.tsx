"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";
import { useInView } from "@/lib/hooks/use-in-view";
import { resizeCanvasForDPR } from "@/lib/utils";
import { DemoFigure } from "@/components/ui/demo-figure";

/**
 * One parcel of liquid in the shear flow. It only knows its own motion and its
 * immediate neighbours — the smooth (laminar) or churning (turbulent) regime is
 * never assigned, it emerges from the local "drag along with your neighbours"
 * rule competing with the momentum a faster pour injects.
 */
interface Parcel {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** True = milk (top band, flows right); false = coffee (bottom band, left). */
  milk: boolean;
  /** Scratch: summed neighbour vertical velocity this step. */
  nbVy: number;
  /** Scratch: neighbour count this step. */
  nbN: number;
}

const COUNT = 680;
const MILK = "#f3e7d2";
const COFFEE = "#b67a40";
const BG = "#241308";
/** Radius over which parcels drag on each other (viscous coupling), in px. */
const COUPLE_R = 20;
/** Vertical-velocity damping — the smoothing half of viscosity. */
const VISC = 0.84;
/** How strongly a parcel matches its neighbours' vertical motion. */
const ALIGN = 0.12;
/** Light separation so the bands keep even thickness instead of collapsing. */
const SEP = 0.12;

/**
 * Seeds two bands — milk on top, coffee below — filling the channel.
 * @param w - Channel width in CSS px.
 * @param h - Channel height in CSS px.
 * @returns A fresh array of parcels.
 */
function seed(w: number, h: number): Parcel[] {
  return Array.from({ length: COUNT }, () => {
    const milk = Math.random() < 0.5;
    const y = milk ? Math.random() * (h / 2) : h / 2 + Math.random() * (h / 2);
    return { x: Math.random() * w, y, vx: 0, vy: 0, milk, nbVy: 0, nbN: 0 };
  });
}

/**
 * Advances every parcel one step with only local rules. Each parcel is pushed
 * toward its band's flow direction, drags its vertical motion toward its
 * neighbours' (viscosity), and is nudged at the shear interface by an amount
 * that grows with the square of the pour speed (momentum). When viscosity wins
 * the interface stays flat (laminar); when momentum wins it rolls into churning
 * eddies that carry parcels across the middle and mix the bands (turbulent).
 * @param parcels - Parcels to advance (mutated in place).
 * @param w - Channel width.
 * @param h - Channel height.
 * @param speed - Pour speed in [0, 1].
 * @param t - Frame counter (drives the travelling shear perturbation).
 */
function step(
  parcels: Parcel[],
  w: number,
  h: number,
  speed: number,
  t: number,
): void {
  const mid = h / 2;
  for (const p of parcels) {
    p.nbVy = 0;
    p.nbN = 0;
  }
  // Local coupling: sense neighbours' vertical motion, and keep a little space.
  for (let i = 0; i < parcels.length; i++) {
    const a = parcels[i];
    for (let j = i + 1; j < parcels.length; j++) {
      const b = parcels[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 < COUPLE_R * COUPLE_R) {
        a.nbVy += b.vy;
        a.nbN++;
        b.nbVy += a.vy;
        b.nbN++;
        const d = Math.sqrt(d2);
        const f = ((COUPLE_R - d) / d / COUPLE_R) * SEP;
        a.vy += dy * f;
        b.vy -= dy * f;
      }
    }
  }
  const drive = 0.4 + speed * 1.9; // horizontal flow speed
  // How turbulent the pour is: zero until a threshold, then ramps to full.
  const turb = Math.max(0, Math.min(1, (speed - 0.32) / 0.68));
  const eddy = turb * turb; // injected momentum grows fast past the threshold
  const buoyK = 0.13 * (1 - turb); // buoyancy fades as the pour takes over
  for (const p of parcels) {
    const dir = p.milk ? 1 : -1;
    p.vx += (dir * drive - p.vx) * 0.1;
    // Viscosity: match your neighbours, then damp. This is the ordering rule.
    if (p.nbN > 0) p.vy += (p.nbVy / p.nbN - p.vy) * ALIGN;
    p.vy *= VISC;
    // Momentum the pour injects: coherent updraft/downdraft columns plus churn,
    // both growing fast with speed. Past the threshold this overwhelms viscosity
    // and carries parcels clear across the interface, mixing the bands.
    if (eddy > 0) {
      p.vy += Math.sin(p.x * 0.05 + t * 0.06) * eddy * 0.7;
      p.vy += (Math.random() - 0.5) * eddy * 1.6;
    }
    // Buoyancy keeps the bands crisp at a gentle pour (milk floats, coffee
    // sinks); it fades as the pour takes over, so once mixed they stay mixed.
    if (buoyK > 0) {
      if (p.milk && p.y > mid) p.vy -= buoyK;
      else if (!p.milk && p.y < mid) p.vy += buoyK;
    }
    p.x += p.vx;
    if (p.x < 0) p.x += w;
    if (p.x > w) p.x -= w;
    p.y += p.vy;
    if (p.y < 2) {
      p.y = 2;
      p.vy *= -0.4;
    }
    if (p.y > h - 2) {
      p.y = h - 2;
      p.vy *= -0.4;
    }
  }
}

/**
 * Draws the two bands of parcels over the espresso backdrop.
 * @param ctx - The 2D rendering context.
 * @param parcels - Parcels to draw.
 * @param w - Channel width.
 * @param h - Channel height.
 */
function draw(
  ctx: CanvasRenderingContext2D,
  parcels: Parcel[],
  w: number,
  h: number,
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, w, h);
  for (const p of parcels) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = p.milk ? MILK : COFFEE;
    ctx.globalAlpha = 0.95;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Maps the pour-speed slider to the flow regime it produces.
 * @param speed - Pour speed in [0, 1].
 * @returns A short label describing the emergent regime.
 */
function regimeLabel(speed: number): string {
  if (speed < 0.4) return "Laminar — a clean edge holds";
  if (speed < 0.68) return "On the edge — eddies starting";
  return "Turbulent — the edge mixes away";
}

/** One static flow panel for the reduced-motion fallback. */
function FlowCell({
  title,
  laminar,
  note,
}: {
  title: string;
  laminar: boolean;
  note: string;
}) {
  return (
    <div className="flex-1">
      <p className="text-espresso-ink mb-2 text-center text-xs font-semibold tracking-wide uppercase">
        {title}
      </p>
      <svg
        viewBox="0 0 160 110"
        className="block h-auto w-full rounded-xl"
        aria-hidden
      >
        <rect x="0" y="0" width="160" height="110" rx="10" fill={BG} />
        <clipPath id={laminar ? "lam-clip" : "turb-clip"}>
          <rect x="0" y="0" width="160" height="110" rx="10" />
        </clipPath>
        <g clipPath={`url(#${laminar ? "lam-clip" : "turb-clip"})`}>
          {laminar
            ? [18, 30, 42, 54].map((y, i) => (
                <path
                  key={y}
                  d={`M-5 ${y} C 40 ${y - 4}, 120 ${y + 4}, 165 ${y}`}
                  fill="none"
                  stroke="#f3e3cc"
                  strokeWidth={i === 3 ? 3 : 4}
                  strokeLinecap="round"
                  opacity={0.92 - i * 0.12}
                />
              ))
            : [
                "M-5 40 C 30 10, 45 70, 80 45 S 130 12, 165 46",
                "M-5 64 C 35 95, 55 30, 86 66 S 132 92, 165 58",
                "M-5 26 C 40 55, 70 18, 96 44 S 140 70, 165 30",
              ].map((d, i) => (
                <path
                  key={d}
                  d={d}
                  fill="none"
                  stroke="#cbb08a"
                  strokeWidth={4}
                  strokeLinecap="round"
                  opacity={0.75 - i * 0.12}
                />
              ))}
        </g>
      </svg>
      <p className="text-muted mt-2 text-center text-xs">{note}</p>
    </div>
  );
}

/**
 * Interactive Canvas2D demo for the Macro section's laminar-flow beat: two
 * counter-flowing bands (milk over coffee) in which every parcel follows one
 * local rule — drag along with its neighbours. A "pour speed" slider tips the
 * emergent regime: gentle pours stay laminar (a clean interface the float/sink
 * rules can build a pattern on), hard pours go turbulent (the bands churn and
 * mix). The regime is never set directly; it emerges from the local rule losing
 * to the momentum a faster pour injects. Reduced-motion users get a static
 * laminar-vs-turbulent illustration instead. A stylised teaching analogy — the
 * real Navier–Stokes fidelity lives in the Section 5 simulator.
 */
export function LaminarDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const parcelsRef = useRef<Parcel[]>([]);
  const rafRef = useRef<number>(0);
  const speedRef = useRef(0.2);
  const reduced = usePrefersReducedMotion();
  const inView = useInView(canvasRef);
  const [speed, setSpeed] = useState(0.2);

  useEffect(() => {
    if (reduced || !inView) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height, dpr } = resizeCanvasForDPR(canvas);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    parcelsRef.current = seed(width, height);

    let t = 0;
    const loop = () => {
      t++;
      step(parcelsRef.current, width, height, speedRef.current, t);
      draw(ctx, parcelsRef.current, width, height);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [reduced, inView]);

  if (reduced) {
    return (
      <DemoFigure
        captionClassName="text-sm text-muted"
        caption="A gentle pour keeps the flow laminar — smooth sheets sliding past, so a clean edge survives. Pour too hard and it turns turbulent, churning the edge away."
      >
        <div className="flex items-stretch gap-4 px-4 pt-4 pb-1">
          <FlowCell
            title="Laminar"
            laminar
            note="Smooth sheets — the edge holds."
          />
          <FlowCell
            title="Turbulent"
            laminar={false}
            note="Churning folds — the edge is lost."
          />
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
            Every parcel follows one rule — drag along with your neighbours.
            Pour gently and that rule wins (smooth, separate sheets); pour hard
            and momentum overwhelms it (churning, mixing). Same rule, different
            knob.
          </p>
          <div className="flex items-center gap-3">
            <label
              htmlFor="laminar-speed"
              className="text-muted text-xs font-medium whitespace-nowrap"
            >
              Pour speed
            </label>
            <input
              id="laminar-speed"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={speed}
              aria-valuetext={regimeLabel(speed)}
              onChange={(e) => {
                const next = Number(e.target.value);
                setSpeed(next);
                speedRef.current = next;
              }}
              className="bg-foam accent-crema h-2 w-full cursor-pointer appearance-none rounded-full"
            />
            <span className="text-espresso-ink w-44 text-right text-xs font-semibold whitespace-nowrap">
              {regimeLabel(speed)}
            </span>
          </div>
        </>
      }
    >
      <canvas
        ref={canvasRef}
        className="block h-56 w-full"
        role="img"
        aria-label="Two streams of liquid — milk flowing one way over coffee flowing the other. Each parcel only drags along with its neighbours. A pour-speed slider tips the whole flow from laminar (smooth, separate sheets with a clean boundary) to turbulent (churning eddies that mix the two), with no one arranging either outcome."
      />
    </DemoFigure>
  );
}

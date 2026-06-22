"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";
import { useInView } from "@/lib/hooks/use-in-view";

const PER_GROUP = 60;
const GROUP_A = "#fff2dc"; // foam-light pour
const GROUP_B = "#c98a4b"; // crema pour
const OMEGA = (2 * Math.PI) / 10;
const AMP = 0.1;
const STIR = 0.25;

interface Tracer {
  x: number;
  y: number;
}

/**
 * The time-dependent double-gyre velocity field — a classic, genuinely chaotic
 * stirring flow. Two tracers that start almost together end up far apart.
 * @param x - Position x in [0, 2].
 * @param y - Position y in [0, 1].
 * @param t - Time.
 * @returns Velocity components `[u, v]`.
 */
function velocity(x: number, y: number, t: number): [number, number] {
  const s = STIR * Math.sin(OMEGA * t);
  const f = s * x * x + (1 - 2 * s) * x;
  const dfdx = 2 * s * x + (1 - 2 * s);
  const u = -Math.PI * AMP * Math.sin(Math.PI * f) * Math.cos(Math.PI * y);
  const v = Math.PI * AMP * Math.cos(Math.PI * f) * Math.sin(Math.PI * y) * dfdx;
  return [u, v];
}

/**
 * Advances a tracer one RK2 step inside the unit-ish domain.
 * @param p - The tracer (mutated).
 * @param t - Current time.
 * @param dt - Step size.
 */
function advect(p: Tracer, t: number, dt: number): void {
  const [u1, v1] = velocity(p.x, p.y, t);
  const [u2, v2] = velocity(p.x + u1 * dt, p.y + v1 * dt, t + dt);
  p.x += ((u1 + u2) / 2) * dt;
  p.y += ((v1 + v2) / 2) * dt;
  p.x = Math.min(2, Math.max(0, p.x));
  p.y = Math.min(1, Math.max(0, p.y));
}

/**
 * Seeds two clouds of tracers at nearly the same point, separated only by `gap`.
 * @param gap - The tiny initial horizontal separation between the two pours.
 * @returns An object with the two tracer groups.
 */
function seed(gap: number): { a: Tracer[]; b: Tracer[] } {
  const make = (cx: number): Tracer[] =>
    Array.from({ length: PER_GROUP }, () => ({
      x: cx + (Math.random() - 0.5) * 0.02,
      y: 0.5 + (Math.random() - 0.5) * 0.02,
    }));
  return { a: make(1.0), b: make(1.0 + gap) };
}

/**
 * Interactive demo for the Macro section: two pours that differ by a
 * hair (the slider) trace wildly different paths through the same stirring
 * flow — sensitivity to initial conditions, made visible.
 */
export function SensitivityDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const groupsRef = useRef(seed(0.02));
  const rafRef = useRef<number>(0);
  const tRef = useRef(0);
  const reduced = usePrefersReducedMotion();
  const inView = useInView(canvasRef);
  const [gap, setGap] = useState(0.02);

  const render = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      fade: boolean,
    ) => {
      if (fade) {
        ctx.fillStyle = "rgba(34, 19, 8, 0.06)";
        ctx.fillRect(0, 0, width, height);
      }
      const { a, b } = groupsRef.current;
      const plot = (group: Tracer[], color: string) => {
        ctx.fillStyle = color;
        for (const p of group) {
          const px = (p.x / 2) * width;
          const py = p.y * height;
          ctx.beginPath();
          ctx.arc(px, py, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      plot(a, GROUP_A);
      plot(b, GROUP_B);
    },
    [],
  );

  const restart = useCallback(
    (nextGap: number) => {
      groupsRef.current = seed(nextGap);
      tRef.current = 0;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        const rect = canvas.getBoundingClientRect();
        ctx.fillStyle = "#221308";
        ctx.fillRect(0, 0, rect.width, rect.height);
      }
    },
    [],
  );

  useEffect(() => {
    if (!inView) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#221308";
    ctx.fillRect(0, 0, rect.width, rect.height);

    const dt = 0.08;

    if (reduced) {
      // Draw the whole divergent trajectory as one static "spaghetti" frame.
      for (let i = 0; i < 700; i++) {
        for (const p of groupsRef.current.a) advect(p, tRef.current, dt);
        for (const p of groupsRef.current.b) advect(p, tRef.current, dt);
        tRef.current += dt;
        render(ctx, rect.width, rect.height, false);
      }
      return;
    }

    const loop = () => {
      for (const p of groupsRef.current.a) advect(p, tRef.current, dt);
      for (const p of groupsRef.current.b) advect(p, tRef.current, dt);
      tRef.current += dt;
      render(ctx, rect.width, rect.height, true);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [inView, reduced, render]);

  return (
    <figure className="overflow-hidden rounded-2xl border border-foam bg-milk shadow-sm">
      <canvas
        ref={canvasRef}
        className="block h-64 w-full"
        role="img"
        aria-label="Two pours of milk start almost on top of each other, then follow completely different paths as the coffee is stirred — showing how a tiny change at the start leads to a very different result."
      />
      <figcaption className="space-y-3 border-t border-foam px-4 py-3">
        <p className="text-sm text-muted">
          Two pours following the exact same rules, differing only by where they
          start — just{" "}
          <span className="font-semibold text-espresso-ink">
            {(gap * 100).toFixed(1)}%
          </span>{" "}
          of the cup apart. Watch them end up nowhere near each other.
        </p>
        <div className="flex items-center gap-3">
          <label
            htmlFor="sensitivity-gap"
            className="text-xs font-medium whitespace-nowrap text-muted"
          >
            Starting gap
          </label>
          <input
            id="sensitivity-gap"
            type="range"
            min={0.002}
            max={0.08}
            step={0.002}
            value={gap}
            onChange={(e) => {
              const next = Number(e.target.value);
              setGap(next);
              restart(next);
            }}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-foam accent-crema"
          />
          <button
            type="button"
            onClick={() => restart(gap)}
            className="rounded-full bg-crema px-4 py-1.5 text-sm font-medium whitespace-nowrap text-milk transition-colors hover:bg-crema-deep"
          >
            Re-pour
          </button>
        </div>
      </figcaption>
    </figure>
  );
}

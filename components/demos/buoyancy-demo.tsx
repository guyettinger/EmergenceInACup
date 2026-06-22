"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";
import { useInView } from "@/lib/hooks/use-in-view";

/**
 * Which of the three agents this particle is — the three "ingredients" the
 * micro level is made of, each with its own density.
 */
type AgentKind = "foam" | "crema" | "espresso";

/**
 * One simulated "agent" — a milk-foam bubble, a speck of crema, or a coffee
 * droplet — that only ever reacts to its own buoyancy and its immediate
 * neighbours.
 */
interface Agent {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Intrinsic lightness: higher = lighter. A particle rises while it is
   * lighter than its surroundings and sinks while heavier (relative buoyancy). */
  buoyancy: number;
  /** Which ingredient this particle is (sets its colour and cohesion). */
  kind: AgentKind;
  /** Scratch: summed buoyancy of neighbours this step. */
  nbSum: number;
  /** Scratch: neighbour count this step. */
  nbN: number;
}

const COUNT = 1000;
const FOAM = "#fff7eb"; // --color-specular: milk microfoam
const CREMA = "#7a4a24"; // --color-crema: coffee crema
const ESPRESSO = "#43281a"; // dark espresso liquid (a touch above the backdrop)

/** Radius over which a particle "feels" the density of its surroundings (px). */
const SENSE_RADIUS = 28;
/** How strongly relative buoyancy drives vertical sorting. */
const BUOY_K = 0.07;
/** Gentle global lift so the sorted column packs against the surface. */
const LIFT = 0.025;
/** Mid-range over which like-kind particles gently pull together (px). */
const COHESION_RADIUS = 18;
/** Cohesion strength per kind — foam's films pull hardest into one skin. */
const COHESION: Record<AgentKind, number> = {
  foam: 0.0016,
  crema: 0.0012,
  espresso: 0.0008,
};
/** Intrinsic lightness per ingredient: foam lightest, espresso heaviest. */
const BUOYANCY: Record<AgentKind, number> = {
  foam: 0.9,
  crema: 0.45,
  espresso: -0.6,
};

/**
 * Builds a fresh, randomly mixed population of agents — a chaotic "pour" of the
 * three ingredients. Each carries its ingredient's intrinsic lightness; the
 * layering then emerges from relative buoyancy rather than being assigned.
 * @param width - Canvas width in CSS pixels.
 * @param height - Canvas height in CSS pixels.
 * @returns A new array of agents.
 */
function seedAgents(width: number, height: number): Agent[] {
  return Array.from({ length: COUNT }, () => {
    const roll = Math.random();
    const kind: AgentKind =
      roll < 0.4 ? "foam" : roll < 0.64 ? "crema" : "espresso";
    // Small per-particle jitter around the ingredient's intrinsic lightness.
    const buoyancy = BUOYANCY[kind] + (Math.random() - 0.5) * 0.1;
    const r =
      kind === "foam"
        ? 4 + Math.random() * 3
        : kind === "crema"
          ? 3.5 + Math.random() * 2.5
          : 3.5 + Math.random() * 2.5;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r,
      buoyancy,
      kind,
      nbSum: 0,
      nbN: 0,
    };
  });
}

/**
 * Advances every agent one step using only local rules. Each particle senses
 * the average lightness of its neighbours, rises if it is lighter than them and
 * sinks if heavier (relative buoyancy), gently pulls toward like neighbours
 * (surface tension) while never overlapping them, and stays inside the cup. The
 * three layers are never assigned — they emerge from these rules alone.
 * @param agents - The agents to advance (mutated in place).
 * @param width - Canvas width.
 * @param height - Canvas height.
 */
function step(agents: Agent[], width: number, height: number): void {
  // Phase 1: reset each particle's view of its surroundings.
  for (const a of agents) {
    a.nbSum = 0;
    a.nbN = 0;
  }
  // Phase 2: pairwise local interactions — sense neighbours, separate, cohere.
  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    for (let j = i + 1; j < agents.length; j++) {
      const b = agents[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 < SENSE_RADIUS * SENSE_RADIUS) {
        // Each particle adds the other to "what's around me".
        a.nbSum += b.buoyancy;
        a.nbN++;
        b.nbSum += a.buoyancy;
        b.nbN++;
      }
      const min = a.r + b.r + 1;
      if (d2 > 0 && d2 < min * min) {
        // Separation — never overlap your near neighbours.
        const d = Math.sqrt(d2);
        const f = (min - d) / d / min;
        a.vx += dx * f * 0.6;
        a.vy += dy * f * 0.6;
        b.vx -= dx * f * 0.6;
        b.vy -= dy * f * 0.6;
      } else if (a.kind === b.kind && d2 < COHESION_RADIUS * COHESION_RADIUS) {
        // Surface tension — like films pull together over a short range, so
        // each ingredient gathers into one coherent skin/layer.
        const d = Math.sqrt(d2);
        const pull = COHESION[a.kind] / d;
        a.vx -= dx * pull;
        a.vy -= dy * pull;
        b.vx += dx * pull;
        b.vy += dy * pull;
      }
    }
  }
  // Phase 3: relative buoyancy + a gentle lift, then integrate and stay in cup.
  for (const a of agents) {
    const avg = a.nbN > 0 ? a.nbSum / a.nbN : 0;
    // Lighter than your surroundings? float. Heavier? sink.
    a.vy -= (a.buoyancy - avg) * BUOY_K;
    a.vy -= LIFT;
    // Damping keeps it calm (laminar, not turbulent).
    a.vx *= 0.92;
    a.vy *= 0.92;
    a.x += a.vx;
    a.y += a.vy;
    // Cup walls and floor / surface.
    if (a.x < a.r) {
      a.x = a.r;
      a.vx *= -0.4;
    }
    if (a.x > width - a.r) {
      a.x = width - a.r;
      a.vx *= -0.4;
    }
    if (a.y < a.r) {
      a.y = a.r;
      a.vy *= -0.3;
    }
    if (a.y > height - a.r) {
      a.y = height - a.r;
      a.vy *= -0.3;
    }
  }
}

/**
 * Draws the current agent population.
 * @param ctx - The 2D rendering context.
 * @param agents - Agents to draw.
 * @param width - Canvas width.
 * @param height - Canvas height.
 */
function draw(
  ctx: CanvasRenderingContext2D,
  agents: Agent[],
  width: number,
  height: number,
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#2a1a0e";
  ctx.fillRect(0, 0, width, height);
  for (const a of agents) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
    ctx.fillStyle =
      a.kind === "foam" ? FOAM : a.kind === "crema" ? CREMA : ESPRESSO;
    ctx.globalAlpha = 0.92;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Interactive Canvas2D demo for the Micro section: many identical local rules
 * (relative buoyancy, surface-tension cohesion, neighbour separation) make the
 * three ingredients self-organize into layers — milk foam, then crema, then
 * espresso — with nobody arranging them. "Stir" re-pours the chaos.
 */
export function BuoyancyDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const agentsRef = useRef<Agent[]>([]);
  const rafRef = useRef<number>(0);
  const reduced = usePrefersReducedMotion();
  const inView = useInView(canvasRef);
  const [running, setRunning] = useState(true);

  const sizeOf = useCallback((canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    return { width: rect.width, height: rect.height, dpr };
  }, []);

  const repour = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    agentsRef.current = seedAgents(rect.width, rect.height);
    setRunning(true);
  }, []);

  useEffect(() => {
    if (!inView) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height, dpr } = sizeOf(canvas);
    ctx.scale(dpr, dpr);
    if (agentsRef.current.length === 0) {
      agentsRef.current = seedAgents(width, height);
    }

    // Reduced motion: settle the system instantly and draw one static frame.
    if (reduced) {
      for (let i = 0; i < 600; i++) step(agentsRef.current, width, height);
      draw(ctx, agentsRef.current, width, height);
      return;
    }

    let frames = 0;
    const loop = () => {
      step(agentsRef.current, width, height);
      draw(ctx, agentsRef.current, width, height);
      frames++;
      if (frames > 900) setRunning(false);
      if (frames <= 900) rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [inView, reduced, sizeOf, running]);

  return (
    <figure className="overflow-hidden rounded-2xl border border-foam bg-milk shadow-sm">
      <canvas
        ref={canvasRef}
        className="block h-64 w-full"
        role="img"
        aria-label="A simulation of three ingredients — milk foam, crema, and espresso. Each particle follows the same simple rules: float if it is light and sink if it is heavy, pull gently toward neighbours of its own kind (surface tension), and push apart when too close. With no one arranging them, they self-organize into layers — milk foam on top, crema in the middle, dark espresso below."
      />
      <figcaption className="flex items-center justify-between gap-3 border-t border-foam px-4 py-3">
        <span className="text-sm text-muted">
          Float or sink, pull together, keep your distance. The layers organize
          themselves.
        </span>
        <button
          type="button"
          onClick={repour}
          className="rounded-full bg-crema px-4 py-1.5 text-sm font-medium text-milk transition-colors hover:bg-crema-deep"
        >
          {reduced ? "Re-pour" : "Stir & re-pour"}
        </button>
      </figcaption>
    </figure>
  );
}

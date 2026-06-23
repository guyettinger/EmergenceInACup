"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { observeVisibility } from "@/lib/utils";
import {
  computeCupParams,
  createFluidSimulator,
  DEFAULT_SIM_CONFIG,
  supportsFluidSimulator,
  type FluidSimulator,
  type SimConfig,
  type SplatInput,
} from "./fluid-engine";
import { deriveSimConfig } from "./pour-mapping";
import type { AppearanceParams, PourParams } from "./types";

/** Parameters for {@link useFluidSimulator}. */
interface UseFluidSimulatorParams {
  /** Current pour parameters (translated to engine knobs via {@link deriveSimConfig}). */
  pour: PourParams;
  /** Current appearance parameters (applied 1:1 onto the engine config). */
  appearance: AppearanceParams;
  /** When false, the simulator does not initialize (e.g. reduced motion). */
  enabled: boolean;
}

/** Result of {@link useFluidSimulator}. */
interface UseFluidSimulatorResult {
  /** Attach to the target `<canvas>`. */
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  /** Whether a WebGL simulator could be created. */
  supported: boolean;
  /** Replay the scripted demo pour (clears the cup first). */
  pourDemo: () => void;
  /** Clear the cup back to espresso + crema. */
  reset: () => void;
}

const DEMO_DURATION = 18000; // ms

/**
 * Sets up and drives the PourMyFriends fluid simulator on a canvas: WebGL
 * feature detection, a scripted demo pour (alive on first load with no input),
 * PourMyFriends-style pointer pouring, an offscreen pause, and cleanup. The
 * latest control values are applied live onto the engine's config object.
 * @param params - The current control values and an enabled flag.
 * @returns Canvas ref, support flag, and demo/reset controls.
 */
export function useFluidSimulator({
  pour,
  appearance,
  enabled,
}: UseFluidSimulatorParams): UseFluidSimulatorResult {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef<SimConfig>({ ...DEFAULT_SIM_CONFIG });
  const queueRef = useRef<SplatInput[]>([]);
  const simRef = useRef<FluidSimulator | null>(null);
  const visibleRef = useRef<boolean>(true);
  const demoRef = useRef<{
    active: boolean;
    start: number;
    prev: { x: number; y: number };
  }>({ active: false, start: 0, prev: { x: 0.5, y: 0.62 } });
  const [supported, setSupported] = useState<boolean>(true);

  // Apply live control changes onto the config object the engine reads. Pour
  // params are translated to engine knobs; appearance params map straight on.
  useEffect(() => {
    Object.assign(configRef.current, deriveSimConfig(pour), appearance);
  }, [pour, appearance]);

  const pourDemo = useCallback(() => {
    simRef.current?.reset();
    queueRef.current.length = 0;
    demoRef.current = {
      active: true,
      start: performance.now(),
      prev: { x: 0.5, y: 0.26 },
    };
  }, []);

  const reset = useCallback(() => {
    demoRef.current.active = false;
    queueRef.current.length = 0;
    simRef.current?.reset();
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let sim: FluidSimulator;
    try {
      if (!supportsFluidSimulator()) throw new Error("unsupported");
      sim = createFluidSimulator({
        canvas,
        config: configRef.current,
        splatQueue: queueRef.current,
        isActive: () => visibleRef.current,
      });
    } catch {
      // Post-mount WebGL feature detection; `supported` starts true (matching
      // the server render) and only flips here once the device is known.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSupported(false);
      return;
    }
    simRef.current = sim;

    const cup = computeCupParams(1, 1); // square canvas → center 0.5, r 0.425

    const isInsideCup = (x: number, y: number): boolean => {
      const dx = (x - cup.center[0]) / cup.radiusUV[0];
      const dy = (y - cup.center[1]) / cup.radiusUV[1];
      return Math.sqrt(dx * dx + dy * dy) <= 1.0 - cup.rimThicknessFrac;
    };

    // Shared stroke emitter (used by both pointer drag and the demo pour),
    // mirroring the PourMyFriends path-stamping math.
    const pourStartRef = { t: performance.now() };
    const emitStroke = (
      prev: { x: number; y: number },
      next: { x: number; y: number },
      pressure: number,
    ) => {
      const ddx = next.x - prev.x;
      const ddy = next.y - prev.y;
      const dist = Math.sqrt(ddx * ddx + ddy * ddy);
      const baseVel = configRef.current.SPLAT_FORCE / 25;
      const vx = dist > 0 ? (ddx / dist) * baseVel * pressure : 0;
      const vy =
        dist > 0 ? (ddy / dist) * baseVel * pressure : -baseVel * pressure;
      const step = 0.012;
      const steps = Math.max(1, Math.ceil(dist / step));
      const elapsedTime = (performance.now() - pourStartRef.t) / 1000;
      const weight = 1 / steps;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        queueRef.current.push({
          x: prev.x + ddx * t,
          y: prev.y + ddy * t,
          dx: vx,
          dy: vy,
          pressure,
          elapsedTime,
          moveDist: dist,
          weight,
        });
      }
      if (queueRef.current.length > 32) {
        queueRef.current.splice(0, queueRef.current.length - 32);
      }
    };

    // Pointer pouring.
    let pointerDown = false;
    const last = { x: 0, y: 0 };
    const toUv = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) / rect.width,
        y: 1 - (e.clientY - rect.top) / rect.height,
      };
    };
    const onDown = (e: PointerEvent) => {
      const p = toUv(e);
      if (!isInsideCup(p.x, p.y)) return;
      pointerDown = true;
      demoRef.current.active = false;
      pourStartRef.t = performance.now();
      last.x = p.x;
      last.y = p.y;
      emitStroke(p, p, 1);
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!pointerDown) return;
      const p = toUv(e);
      if (!isInsideCup(p.x, p.y)) return;
      emitStroke({ x: last.x, y: last.y }, p, 1);
      last.x = p.x;
      last.y = p.y;
    };
    const onUp = () => {
      pointerDown = false;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    // Scripted demo pour: build a base, wiggle a rosetta, pull a stem through.
    const demoTick = window.setInterval(() => {
      const demo = demoRef.current;
      if (!demo.active || !visibleRef.current) return;
      const elapsed = performance.now() - demo.start;
      if (elapsed > DEMO_DURATION) {
        demo.active = false;
        return;
      }
      const t = elapsed / DEMO_DURATION;
      // UV space is y-up (y = 1 is the top of the cup, the "far" side; y = 0 is
      // the bottom, the "near" side toward the viewer). A rosetta is poured by
      // laying stacked leaves while easing the pitcher away, then pulling a thin
      // stem back through them toward the viewer so the leaf tips fan downward.
      const BASE = 0.08; // settle the rounded apex first
      const WIGGLE_END = 0.85; // wiggle through here, then drag the stem (a quick final pull)
      let next: { x: number; y: number };
      if (t < BASE) {
        // Settle the rounded apex near the bottom (near side).
        next = { x: 0.5, y: 0.26 };
      } else if (t < WIGGLE_END) {
        // Wiggle side to side while easing the pour up toward the far side. A
        // narrow-wide-narrow envelope gives the leaf silhouette (small apex on
        // the bottom, widest in the middle, narrowing to the tail). The leaves
        // are laid flat here; their curve comes from the stem drag below.
        const v = (t - BASE) / (WIGGLE_END - BASE); // 0 (bottom) → 1 (top)
        const periods = 4; // many thin leaves
        const theta = v * Math.PI * 2 * periods;
        const env = Math.exp(-2 * v); // leaves shrink exponentially, bottom → top
        const amplitude = 0.29 * env;
        const wiggle = Math.sin(theta) * amplitude;
        const curve = 0.1 * env; // arc the leaf tips upward, scaled by leaf size
        next = {
          x: 0.5 + wiggle,
          y: 0.24 + v * 0.5 + curve * Math.abs(Math.sin(theta)), // 0.24 → 0.74
        };
      } else {
        // Drag a thin stem from the far side down through the whole pattern to
        // the apex — this pulls the leaf tips down into their curved arcs and
        // leaves the tail at the top.
        const k = (t - WIGGLE_END) / (1 - WIGGLE_END);
        next = { x: 0.5, y: 0.74 - k * 0.52 }; // 0.74 → 0.22 (drag down)
      }
      emitStroke(demo.prev, next, 1);
      demo.prev = next;
    }, 16);

    const stopVisibility = observeVisibility(
      canvas,
      (visible) => {
        visibleRef.current = visible;
      },
      { threshold: 0.05 },
    );

    pourDemo();

    return () => {
      window.clearInterval(demoTick);
      stopVisibility();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      sim.destroy();
      simRef.current = null;
    };
  }, [enabled, pourDemo]);

  return { canvasRef, supported, pourDemo, reset };
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  computeCupParams,
  createFluidSimulator,
  DEFAULT_SIM_CONFIG,
  supportsFluidSimulator,
  type FluidSimulator,
  type SimConfig,
  type SplatInput,
} from "./fluid-engine";
import type { SimulatorParams } from "./types";

/** Parameters for {@link useFluidSimulator}. */
interface UseFluidSimulatorParams {
  /** Current user control values (applied live onto the engine config). */
  params: SimulatorParams;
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

const DEMO_DURATION = 6500; // ms

/**
 * Sets up and drives the PourMyFriends fluid simulator on a canvas: WebGL
 * feature detection, a scripted demo pour (alive on first load with no input),
 * PourMyFriends-style pointer pouring, an offscreen pause, and cleanup. The
 * latest control values are applied live onto the engine's config object.
 * @param params - The current control values and an enabled flag.
 * @returns Canvas ref, support flag, and demo/reset controls.
 */
export function useFluidSimulator({
  params,
  enabled,
}: UseFluidSimulatorParams): UseFluidSimulatorResult {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef<SimConfig>({ ...DEFAULT_SIM_CONFIG });
  const queueRef = useRef<SplatInput[]>([]);
  const simRef = useRef<FluidSimulator | null>(null);
  const visibleRef = useRef<boolean>(true);
  const demoRef = useRef<{ active: boolean; start: number; prev: { x: number; y: number } }>(
    { active: false, start: 0, prev: { x: 0.5, y: 0.62 } },
  );
  const [supported, setSupported] = useState<boolean>(true);

  // Apply live control changes onto the config object the engine reads.
  useEffect(() => {
    Object.assign(configRef.current, params);
  }, [params]);

  const pourDemo = useCallback(() => {
    simRef.current?.reset();
    queueRef.current.length = 0;
    demoRef.current = {
      active: true,
      start: performance.now(),
      prev: { x: 0.5, y: 0.66 },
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
      const vy = dist > 0 ? (ddy / dist) * baseVel * pressure : -baseVel * pressure;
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
      let next: { x: number; y: number };
      if (t < 0.78) {
        // Wiggle side to side while easing the pour toward the front.
        const wiggle = Math.sin(elapsed * 0.012) * 0.14;
        next = { x: 0.5 + wiggle, y: 0.66 - t * 0.16 };
      } else {
        // Pull a stem straight up the middle to finish the leaf.
        const k = (t - 0.78) / 0.22;
        next = { x: 0.5, y: 0.34 + k * 0.42 };
      }
      emitStroke(demo.prev, next, 1);
      demo.prev = next;
    }, 16);

    const observer = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.05 },
    );
    observer.observe(canvas);

    pourDemo();

    return () => {
      window.clearInterval(demoTick);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      sim.destroy();
      simRef.current = null;
    };
  }, [enabled, pourDemo]);

  return { canvasRef, supported, pourDemo, reset };
}

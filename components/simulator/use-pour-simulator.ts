"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { observeVisibility } from "@/lib/utils";
import { createPourEngine, type PourEngine } from "./pour-engine";
import { createPourSession, type PourSession } from "./pour-session";
import { VIEW_HALF, type PourStatus } from "./stream";
import { createSurfaceQuality } from "./surface-quality";
import { toStreamParams, type PourSettings } from "./types";

/** Parameters for {@link usePourSimulator}. */
interface UsePourSimulatorParams {
  /** Current slider values. Changes apply to the pour in progress. */
  settings: PourSettings;
  /** When false, nothing starts (for example, with reduced motion). */
  enabled: boolean;
}

/** Result of {@link usePourSimulator}. */
interface UsePourSimulatorResult {
  /** Attach to the cup's `<canvas>`. */
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  /** Attach to the bar whose width shows how full the cup is. */
  fullnessRef: React.RefObject<HTMLDivElement | null>;
  /** Whether this browser can run the simulator. */
  supported: boolean;
  /** What is happening in the cup. */
  status: PourStatus;
  /** Whether there is a visitor's pour to replay. */
  canReplay: boolean;
  /** Empties the cup and plays the scripted rosetta. */
  pourDemo: () => void;
  /** Empties the cup and plays the visitor's last pour. */
  replay: () => void;
  /** Empties the cup. */
  reset: () => void;
}

/** Turns a pointer event into a position in the cup. */
function toCupPosition(event: PointerEvent, canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (((event.clientX - rect.left) / rect.width) * 2 - 1) * VIEW_HALF,
    y: (1 - ((event.clientY - rect.top) / rect.height) * 2) * VIEW_HALF,
  };
}

/**
 * Lets one finger or mouse button pour. A finger is followed exactly; a mouse
 * or trackpad is smoothed.
 * @param canvas - The cup.
 * @param session - The session to pour into.
 * @returns A cleanup function.
 */
function listenForPouring(
  canvas: HTMLCanvasElement,
  session: PourSession,
): () => void {
  let activePointer: number | null = null;

  const onDown = (event: PointerEvent) => {
    if (activePointer !== null || event.button !== 0) return;
    activePointer = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    const { x, y } = toCupPosition(event, canvas);
    session.setSteady(event.pointerType === "mouse"); // Trackpads count as mice.
    session.press(x, y);
  };
  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== activePointer) return;
    const { x, y } = toCupPosition(event, canvas);
    session.move(x, y);
  };
  const onEnd = (event: PointerEvent) => {
    if (event.pointerId !== activePointer) return;
    activePointer = null;
    session.release();
  };

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onEnd);
  window.addEventListener("pointercancel", onEnd);
  return () => {
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onEnd);
    window.removeEventListener("pointercancel", onEnd);
  };
}

/**
 * Runs the latte simulator on a canvas: starts the demo when the cup first
 * comes on screen, lets the visitor pour, pauses while the cup can't be seen,
 * and recovers if the browser takes the graphics context away.
 * @param params - The slider values and whether to run.
 * @returns Refs, state for the page, and the cup's actions.
 */
export function usePourSimulator({
  settings,
  enabled,
}: UsePourSimulatorParams): UsePourSimulatorResult {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullnessRef = useRef<HTMLDivElement | null>(null);
  const sessionRef = useRef<PourSession | null>(null);
  const paramsRef = useRef(toStreamParams(settings));
  const [supported, setSupported] = useState(true);
  const [status, setStatus] = useState<PourStatus>("Ready");
  const [canReplay, setCanReplay] = useState(false);
  /** Goes up each time the browser gives the graphics context back. */
  const [contextNumber, setContextNumber] = useState(0);

  useEffect(() => {
    paramsRef.current = toStreamParams(settings);
  }, [settings]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || !canvas) return;

    let engine: PourEngine;
    try {
      engine = createPourEngine({ canvas });
    } catch {
      // Whether the browser can run this is only known here, after mounting.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSupported(false);
      return;
    }
    const session = createPourSession({
      surface: engine,
      getParams: () => paramsRef.current,
    });
    sessionRef.current = session;
    session.setVisible(false);
    session.playDemo();

    const quality = createSurfaceQuality();
    let lastFrame = 0;
    let frameId = 0;
    let onScreen = false;
    let contextLost = false;

    const onFrame = (now: number) => {
      frameId = requestAnimationFrame(onFrame);
      const snapshot = session.frame(now);
      // Judged only during the demo, so sharpness never changes mid-pour.
      if (snapshot.mode === "demo") {
        const size = quality.sample(now - lastFrame);
        if (size !== null) {
          engine.resize(size);
          engine.draw(paramsRef.current.shade);
        }
      }
      lastFrame = now;
      if (fullnessRef.current) {
        fullnessRef.current.style.width = `${snapshot.fill * 100}%`;
      }
      setStatus(snapshot.status);
      setCanReplay(snapshot.canReplay);
    };
    const updateRunning = () => {
      const running =
        onScreen && !contextLost && document.visibilityState === "visible";
      session.setVisible(running);
      cancelAnimationFrame(frameId);
      if (running) frameId = requestAnimationFrame(onFrame);
    };

    const onContextLost = (event: Event) => {
      event.preventDefault(); // Asks the browser to give it back.
      contextLost = true;
      updateRunning();
    };
    const onContextRestored = () => setContextNumber((n) => n + 1);

    const stopPouring = listenForPouring(canvas, session);
    const stopObserving = observeVisibility(
      canvas,
      (visible) => {
        onScreen = visible;
        updateRunning();
      },
      { threshold: 0.05 },
    );
    document.addEventListener("visibilitychange", updateRunning);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    return () => {
      cancelAnimationFrame(frameId);
      stopPouring();
      stopObserving();
      document.removeEventListener("visibilitychange", updateRunning);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      sessionRef.current = null;
      if (!contextLost) engine.destroy();
    };
  }, [enabled, contextNumber]);

  const pourDemo = useCallback(() => sessionRef.current?.playDemo(), []);
  const replay = useCallback(() => sessionRef.current?.replay(), []);
  const reset = useCallback(() => sessionRef.current?.reset(), []);

  return {
    canvasRef,
    fullnessRef,
    supported,
    status,
    canReplay,
    pourDemo,
    replay,
    reset,
  };
}

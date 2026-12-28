import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LatteSimulator } from "./latte-simulator";
import type { StreamCommand } from "./stream";

/** What the fake engines were asked to do, and switches for each test. */
const world = vi.hoisted(() => ({
  engines: [] as {
    commands: StreamCommand[];
    destroyed: boolean;
    sizes: number[];
  }[],
  supported: true,
  reducedMotion: false,
}));

vi.mock("@/lib/hooks/use-prefers-reduced-motion", () => ({
  usePrefersReducedMotion: () => world.reducedMotion,
}));

vi.mock("./pour-engine", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./pour-engine")>()),
  createPourEngine: () => {
    if (!world.supported) throw new Error("unsupported");
    const engine = {
      commands: [] as StreamCommand[],
      destroyed: false,
      sizes: [] as number[],
    };
    world.engines.push(engine);
    return {
      surfaceSize: 1024,
      empty: () => {
        engine.commands = [];
      },
      step: (command: StreamCommand) => engine.commands.push(command),
      draw: () => undefined,
      resize: (size: number) => engine.sizes.push(size),
      destroy: () => {
        engine.destroyed = true;
      },
    };
  },
}));

let frames: Map<number, FrameRequestCallback>;
let nextFrame: number;
let now: number;
let showCanvas: (visible: boolean) => void;

beforeEach(() => {
  Object.assign(world, { engines: [], supported: true, reducedMotion: false });
  frames = new Map();
  nextFrame = 1;
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(nextFrame, callback);
    return nextFrame++;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        showCanvas = (visible) => callback([{ isIntersecting: visible }]);
      }
      observe() {}
      disconnect() {}
    },
  );
  HTMLElement.prototype.setPointerCapture = () => undefined;
  // 106 px across, so 50 px is one cup radius and (53, 53) is the center.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 106, 106),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Runs animation frames, at 60 a second unless told otherwise. */
function runFrames(count: number, frameMs = 1000 / 60) {
  act(() => {
    for (let i = 0; i < count; i++) {
      const due = [...frames.values()];
      frames.clear();
      now += frameMs;
      due.forEach((callback) => callback(now));
    }
  });
}

function renderOnScreen(): HTMLCanvasElement {
  const { container } = render(<LatteSimulator />);
  act(() => showCanvas(true));
  const canvas = container.querySelector("canvas");
  if (!canvas) throw new Error("no canvas");
  return canvas;
}

const engine = () => world.engines[world.engines.length - 1];
const lastCommand = () => engine().commands[engine().commands.length - 1];
const pointer = (pointerId: number, x: number, y: number) => ({
  pointerId,
  button: 0,
  clientX: x,
  clientY: y,
});

describe("LatteSimulator", () => {
  it("shows the still latte when the browser can't run it", () => {
    world.supported = false;
    const { container } = render(<LatteSimulator />);
    expect(container.querySelector("canvas")).toBeNull();
    expect(screen.getByText(/doesn't support/)).toBeTruthy();
  });

  it("shows the still latte when reduced motion is on", () => {
    world.reducedMotion = true;
    render(<LatteSimulator />);
    expect(world.engines).toHaveLength(0);
    expect(screen.getByText(/prefers reduced motion/)).toBeTruthy();
  });

  it("plays the demo once the cup is on screen", () => {
    render(<LatteSimulator />);
    runFrames(20);
    expect(engine().commands).toHaveLength(0);
    act(() => showCanvas(true));
    runFrames(20);
    expect(engine().commands.length).toBeGreaterThan(15);
  });

  it("invites a pour and says what is happening in the cup", () => {
    renderOnScreen();
    expect(screen.getByText("Press and hold to pour")).toBeTruthy();
    runFrames(10);
    expect(screen.getByRole("status").textContent).toBe("Filling");
    runFrames(200);
    expect(screen.getByRole("status").textContent).toBe(
      "Foam is on the surface",
    );
  });

  it("offers a replay only after the visitor has poured", () => {
    const canvas = renderOnScreen();
    const replay = screen.getByRole<HTMLButtonElement>("button", {
      name: "Replay my pour",
    });
    runFrames(5);
    expect(replay.disabled).toBe(true);
    fireEvent.pointerDown(canvas, pointer(1, 53, 53));
    runFrames(5);
    expect(replay.disabled).toBe(false);
  });

  it("pours where the pointer is", () => {
    const canvas = renderOnScreen();
    fireEvent.pointerDown(canvas, pointer(1, 78, 28));
    runFrames(3);
    expect(lastCommand().at[0]).toBeCloseTo(0.5, 10);
    expect(lastCommand().at[1]).toBeCloseTo(0.5, 10);
  });

  it("smooths a mouse but follows a finger exactly", () => {
    const canvas = renderOnScreen();
    const reach = (pointerType: string) => {
      const at = (x: number) => ({ ...pointer(1, x, 53), pointerType });
      fireEvent.pointerDown(canvas, at(53));
      runFrames(3);
      fireEvent.pointerMove(canvas, at(78));
      runFrames(1);
      const x = lastCommand().at[0];
      fireEvent.pointerUp(canvas, at(78));
      runFrames(30);
      return x;
    };
    expect(reach("mouse")).toBeLessThan(0.25);
    expect(reach("touch")).toBeCloseTo(0.5, 10);
  });

  it("ignores a second finger", () => {
    const canvas = renderOnScreen();
    fireEvent.pointerDown(canvas, pointer(1, 53, 53));
    fireEvent.pointerDown(canvas, pointer(2, 90, 53));
    fireEvent.pointerMove(canvas, pointer(2, 95, 53));
    runFrames(3);
    expect(lastCommand().at[0]).toBeCloseTo(0, 10);
    fireEvent.pointerUp(canvas, pointer(2, 95, 53));
    runFrames(3);
    expect(lastCommand().lighten).toBeGreaterThan(0);
  });

  it("stops pouring when the system interrupts the touch", () => {
    const canvas = renderOnScreen();
    fireEvent.pointerDown(canvas, pointer(1, 53, 53));
    runFrames(5);
    expect(lastCommand().lighten).toBeGreaterThan(0);
    fireEvent.pointerCancel(canvas, pointer(1, 53, 53));
    runFrames(2);
    expect(lastCommand().lighten).toBe(0);
  });

  it("restarts after the graphics context is lost and comes back", () => {
    const canvas = renderOnScreen();
    runFrames(30);
    const lost = new Event("webglcontextlost", { cancelable: true });
    act(() => {
      canvas.dispatchEvent(lost);
    });
    expect(lost.defaultPrevented).toBe(true);
    const before = engine().commands.length;
    runFrames(5);
    expect(engine().commands).toHaveLength(before);
    act(() => {
      canvas.dispatchEvent(new Event("webglcontextrestored"));
    });
    act(() => showCanvas(true));
    runFrames(10);
    expect(world.engines).toHaveLength(2);
    // Its textures went with the old context, so there is nothing to delete.
    expect(world.engines[0].destroyed).toBe(false);
    expect(engine().commands.length).toBeGreaterThan(5);
  });

  it("frees the graphics card when it leaves the page", () => {
    const { unmount } = render(<LatteSimulator />);
    unmount();
    expect(engine().destroyed).toBe(true);
  });

  it("lowers sharpness for a slow demo but never during a pour", () => {
    const canvas = renderOnScreen();
    fireEvent.pointerDown(canvas, pointer(1, 53, 53));
    runFrames(100, 40);
    expect(engine().sizes).toEqual([]);
    fireEvent.pointerUp(canvas, pointer(1, 53, 53));
    fireEvent.click(screen.getByRole("button", { name: "Pour for me" }));
    runFrames(70, 40);
    expect(engine().sizes).toEqual([768]);
  });

  it("groups the sliders", () => {
    renderOnScreen();
    for (const name of ["Flow rate", "Pour speed", "Milk temperature"]) {
      expect(screen.getByLabelText(name).closest("details")).toBeNull();
    }
    const fineTune = screen.getByText("Fine-tune").closest("details");
    if (!fineTune) throw new Error("no Fine-tune group");
    expect(within(fineTune).getByLabelText("Leaf lines")).toBeTruthy();
    expect(within(fineTune).getByLabelText("Heart split")).toBeTruthy();
  });

  it("applies a slider to the pour in progress", () => {
    renderOnScreen();
    runFrames(5);
    fireEvent.change(screen.getByLabelText("Milk temperature"), {
      target: { value: "50" },
    });
    runFrames(3);
    expect(world.engines).toHaveLength(1);
    expect(lastCommand().drag).toBeCloseTo(2.4, 10);
  });
});

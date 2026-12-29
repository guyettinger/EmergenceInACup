import { afterEach, describe, expect, it, vi } from "vitest";
import { createPourEngine } from "./pour-engine";
import * as shaders from "@/shaders/glsl";

/** Makes every canvas hand out a WebGL2 context with only these extensions. */
function fakeWebGl2(extensions: string[] | null) {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
    type: string,
  ) =>
    extensions && type === "webgl2"
      ? {
          getExtension: (name: string) =>
            extensions.includes(name) ? {} : null,
        }
      : null) as unknown as HTMLCanvasElement["getContext"]);
}

afterEach(() => vi.restoreAllMocks());

describe("createPourEngine", () => {
  const NEEDS = "The latte simulator needs WebGL2 with float textures.";
  const create = () =>
    createPourEngine({ canvas: document.createElement("canvas") });

  it.each([
    ["WebGL2 is missing", null],
    ["it can't draw to float textures", []],
  ])("says why it can't start when %s", (_name, extensions) => {
    fakeWebGl2(extensions);
    expect(create).toThrow(NEEDS);
  });

  it.each(["EXT_color_buffer_float", "EXT_color_buffer_half_float"])(
    "accepts a browser with %s",
    (extension) => {
      fakeWebGl2([extension]);
      // The fake can't compile shaders, so it gets past the check and no more.
      expect(create).toThrow(/createProgram/);
    },
  );
});

describe("when the engine fails to start", () => {
  /** A WebGL2 context where everything works except what is overridden. */
  function workingWebGl2(overrides: Record<string, unknown>) {
    const loseContext = vi.fn();
    const base: Record<string, unknown> = {
      FRAMEBUFFER_COMPLETE: 1,
      checkFramebufferStatus: () => 1,
      isContextLost: () => false,
      getShaderParameter: () => true,
      getProgramParameter: () => true,
      createShader: () => ({}),
      getExtension: () => ({ loseContext }),
      ...overrides,
    };
    const gl = new Proxy(base, {
      get: (target, name) =>
        name in target ? target[String(name)] : () => ({}),
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      gl as unknown as null,
    );
    return { loseContext };
  }
  const create = () =>
    createPourEngine({ canvas: document.createElement("canvas") });

  it("starts when everything works", () => {
    const { loseContext } = workingWebGl2({});
    expect(create).not.toThrow();
    expect(loseContext).not.toHaveBeenCalled();
  });

  it("fails if the device can't draw to its textures", () => {
    const { loseContext } = workingWebGl2({ checkFramebufferStatus: () => 0 });
    expect(create).toThrow(/can't draw/);
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it("frees the graphics card if a shader fails", () => {
    const { loseContext } = workingWebGl2({
      getShaderParameter: () => false,
      getShaderInfoLog: () => "bad shader",
    });
    expect(create).toThrow("bad shader");
    expect(loseContext).toHaveBeenCalledOnce();
  });
});

describe("shaders", () => {
  it("declare their version once, on the first line", () => {
    const { commonShader, fullscreenShader, ...rest } = shaders;
    expect(commonShader.startsWith("#version 300 es\n")).toBe(true);
    expect(fullscreenShader.startsWith("#version 300 es\n")).toBe(true);
    for (const [name, source] of Object.entries(rest)) {
      expect(source, name).not.toContain("#version 300 es");
    }
  });
});

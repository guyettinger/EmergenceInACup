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

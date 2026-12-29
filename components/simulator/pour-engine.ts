import {
  commonShader,
  drawCupShader,
  fillCupShader,
  flowDivergenceShader,
  flowPressureShader,
  flowProjectShader,
  fullscreenShader,
  noiseShader,
  streamForceShader,
  surfaceMoveShader,
} from "@/shaders/glsl";
import type { PourSurface } from "./pour-session";
import {
  DEFAULT_STREAM_PARAMS,
  STEP_SECONDS,
  type Point,
  type StreamCommand,
} from "./stream";

/** Sizes the surface picture can be, sharpest first. */
export const SURFACE_SIZES = [1024, 768, 512] as const;

/** Width and height of the surface picture, in pixels. */
export type SurfaceSize = (typeof SURFACE_SIZES)[number];

/** Width and height of the flow grid. The shaders assume this value. */
export const FLOW_SIZE = 128;

const PRESSURE_ROUNDS = 40;

/** Moves and draws the liquid in one cup. */
export interface PourEngine extends PourSurface {
  /** Current size of the surface picture. */
  readonly surfaceSize: SurfaceSize;
  /** Changes sharpness, keeping what is in the cup. */
  resize(size: SurfaceSize): void;
  /** The surface as RGBA floats: milk, crema, leaf line, unused. */
  readSurface(): Float32Array;
  /** The flow grid as RGBA floats: velocity x and y, then unused. */
  readFlow(): Float32Array;
  /** Frees everything on the graphics card. */
  destroy(): void;
}

/** A texture that can be drawn into. */
interface Target {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  size: number;
}

/** Two targets: read one while writing the other, then swap. */
interface TargetPair {
  read: Target;
  write: Target;
}

interface Pass {
  program: WebGLProgram;
  uniforms: Map<string, WebGLUniformLocation>;
}

/** Arguments for one pass. */
interface RunArgs {
  pass: Pass;
  /** Where to draw, or null for the canvas. */
  target: Target | null;
  textures?: Record<string, Target>;
  values?: Record<string, number | Point>;
}

function getContext(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
  });
  if (!gl) return null;
  // Either one allows drawing to the 16-bit float textures used here.
  const full = gl.getExtension("EXT_color_buffer_float");
  const half = gl.getExtension("EXT_color_buffer_half_float");
  return full || half ? gl : null;
}

function compile(gl: WebGL2RenderingContext, body: string): Pass {
  const program = gl.createProgram();
  const sources: [number, string][] = [
    [gl.VERTEX_SHADER, fullscreenShader],
    [gl.FRAGMENT_SHADER, `${commonShader}\n${body}`],
  ];
  for (const [type, source] of sources) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Could not create a shader.");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "Shader failed.");
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Program failed.");
  }
  const uniforms = new Map<string, WebGLUniformLocation>();
  const count: number = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(program, i)?.name;
    const location = name && gl.getUniformLocation(program, name);
    if (name && location) uniforms.set(name, location);
  }
  return { program, uniforms };
}

/** Arguments for {@link createPourEngine}. */
interface CreatePourEngineArgs {
  /** The canvas to draw on. Its width and height are set to match. */
  canvas: HTMLCanvasElement;
  /** Starting sharpness. Defaults to the sharpest. */
  surfaceSize?: SurfaceSize;
}

/**
 * Creates an engine with an empty cup.
 * @param args - The canvas and starting sharpness.
 * @returns The engine.
 * @throws Error if the browser can't run it.
 */
export function createPourEngine({
  canvas,
  surfaceSize = SURFACE_SIZES[0],
}: CreatePourEngineArgs): PourEngine {
  const gl = getContext(canvas);
  if (!gl) {
    throw new Error("The latte simulator needs WebGL2 with float textures.");
  }
  try {
    return buildEngine({ gl, canvas, surfaceSize });
  } catch (error) {
    // Frees whatever was made before the failure.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    throw error;
  }
}

/** Arguments for {@link buildEngine}. */
interface BuildEngineArgs {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  surfaceSize: SurfaceSize;
}

function buildEngine({ gl, canvas, surfaceSize }: BuildEngineArgs): PourEngine {
  const passes = {
    fillCup: compile(gl, noiseShader + fillCupShader),
    streamForce: compile(gl, streamForceShader),
    flowDivergence: compile(gl, flowDivergenceShader),
    flowPressure: compile(gl, flowPressureShader),
    flowProject: compile(gl, flowProjectShader),
    surfaceMove: compile(gl, surfaceMoveShader),
    drawCup: compile(gl, noiseShader + drawCupShader),
  };

  function createTarget(size: number, format: "R" | "RG" | "RGBA"): Target {
    const internal = { R: gl.R16F, RG: gl.RG16F, RGBA: gl.RGBA16F }[format];
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, internal, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) {
      throw new Error("This device can't draw to the textures it needs.");
    }
    return { texture, framebuffer, size };
  }

  const createPair = (size: number, format: "R" | "RG" | "RGBA") => ({
    read: createTarget(size, format),
    write: createTarget(size, format),
  });

  function swap(pair: TargetPair): void {
    [pair.read, pair.write] = [pair.write, pair.read];
  }

  function deleteTarget({ texture, framebuffer }: Target): void {
    gl.deleteTexture(texture);
    gl.deleteFramebuffer(framebuffer);
  }

  const flow = createPair(FLOW_SIZE, "RG");
  const pressure = createPair(FLOW_SIZE, "R");
  const divergence = createTarget(FLOW_SIZE, "R");
  let surface = createPair(surfaceSize, "RGBA");
  let currentSize: SurfaceSize = surfaceSize;
  canvas.width = canvas.height = surfaceSize;

  const vertexArray = gl.createVertexArray();
  gl.bindVertexArray(vertexArray);

  function run({ pass, target, textures = {}, values = {} }: RunArgs): void {
    gl.useProgram(pass.program);
    Object.entries(textures).forEach(([name, source], unit) => {
      const location = pass.uniforms.get(name);
      if (!location) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, source.texture);
      gl.uniform1i(location, unit);
    });
    for (const [name, value] of Object.entries(values)) {
      const location = pass.uniforms.get(name);
      if (!location) continue;
      if (typeof value === "number") gl.uniform1f(location, value);
      else gl.uniform2f(location, value[0], value[1]);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null);
    const size = target?.size ?? currentSize;
    gl.viewport(0, 0, size, size);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function clear(target: Target): void {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  function read(target: Target): Float32Array {
    const pixels = new Float32Array(target.size * target.size * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.readPixels(0, 0, target.size, target.size, gl.RGBA, gl.FLOAT, pixels);
    return pixels;
  }

  function empty(): void {
    [flow.read, flow.write, pressure.read, pressure.write].forEach(clear);
    run({ pass: passes.fillCup, target: surface.read });
  }

  function moveFlow(command: StreamCommand): void {
    run({
      pass: passes.streamForce,
      target: flow.write,
      textures: { uFlow: flow.read },
      values: {
        uStreamAt: command.at,
        uWakeFrom: command.wakeFrom,
        uWakePull: command.wakePull,
        uReach: command.reach,
        uMilkRate: command.flow,
        uSourceRadius: command.sourceRadius,
        uDt: STEP_SECONDS,
        uDrag: command.drag,
        uForce: command.force,
        uForceRadius: command.forceRadius,
      },
    });
    swap(flow);
    run({
      pass: passes.flowDivergence,
      target: divergence,
      textures: { uFlow: flow.read },
    });
    for (let i = 0; i < PRESSURE_ROUNDS; i++) {
      run({
        pass: passes.flowPressure,
        target: pressure.write,
        textures: { uPressure: pressure.read, uDivergence: divergence },
      });
      swap(pressure);
    }
    run({
      pass: passes.flowProject,
      target: flow.write,
      textures: { uFlow: flow.read, uPressure: pressure.read },
    });
    swap(flow);
  }

  function moveSurface(command: StreamCommand): void {
    for (const move of command.moves) {
      run({
        pass: passes.surfaceMove,
        target: surface.write,
        textures: { uFlow: flow.read, uSurface: surface.read },
        values: {
          uStreamAt: move.at,
          uWakeFrom: move.wakeFrom,
          uReach: command.reach,
          uMilkRate: command.flow,
          uSourceRadius: command.sourceRadius,
          uDt: STEP_SECONDS / command.moves.length,
          uLineAmount: command.lineAmount,
          uLineSide: command.lineSide,
          uLineWidth: command.lineWidth,
          uLighten: command.lighten,
          uSurfaceSize: currentSize,
        },
      });
      swap(surface);
    }
  }

  empty();

  return {
    get surfaceSize() {
      return currentSize;
    },
    empty,
    step(command) {
      moveFlow(command);
      moveSurface(command);
    },
    draw(shade) {
      run({
        pass: passes.drawCup,
        target: null,
        textures: { uSurface: surface.read },
        values: {
          uSurfaceSize: currentSize,
          uLineShade: shade,
          uLineMargin: DEFAULT_STREAM_PARAMS.edge,
          uLineCut: DEFAULT_STREAM_PARAMS.cut,
          uLineSoftness: DEFAULT_STREAM_PARAMS.soft,
        },
      });
    },
    resize(size) {
      if (size === currentSize) return;
      const next = createPair(size, "RGBA");
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, surface.read.framebuffer);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, next.read.framebuffer);
      gl.blitFramebuffer(
        0,
        0,
        currentSize,
        currentSize,
        0,
        0,
        size,
        size,
        gl.COLOR_BUFFER_BIT,
        gl.LINEAR,
      );
      deleteTarget(surface.read);
      deleteTarget(surface.write);
      surface = next;
      currentSize = size;
      canvas.width = canvas.height = size;
    },
    readSurface: () => read(surface.read),
    readFlow: () => read(flow.read),
    destroy() {
      // Leave the context itself alone: React's development mode mounts twice
      // on the same canvas, and a canvas only ever has one context.
      [
        flow.read,
        flow.write,
        pressure.read,
        pressure.write,
        divergence,
        surface.read,
        surface.write,
      ].forEach(deleteTarget);
      Object.values(passes).forEach(({ program }) => gl.deleteProgram(program));
      gl.deleteVertexArray(vertexArray);
    },
  };
}

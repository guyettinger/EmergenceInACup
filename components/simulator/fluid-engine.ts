import {
  advectionShader,
  baseVertexShader,
  curlShader,
  displayShader,
  divergenceShader,
  gradientShader,
  macCormackShader,
  pressureShader,
  scaleShader,
  splatShader,
  vorticityShader,
} from "@/shaders/glsl";

/**
 * Faithful web (raw-WebGL) port of the PourMyFriends "Rosetta" latte-art fluid
 * simulator. The GPU pipeline, milk/crema dye model, cup mask, MacCormack
 * advection, and display shading match the original; only the host (expo-gl →
 * canvas, PanResponder → pointer events) is adapted.
 */

/** RGB color with components in the 0–1 range. */
export interface RGBColor {
  /** Red 0–1. */
  r: number;
  /** Green 0–1. */
  g: number;
  /** Blue 0–1. */
  b: number;
}

/**
 * Global simulation configuration (mutable; the React layer writes to it so
 * slider changes take effect on the next frame). Values match PourMyFriends.
 */
export interface SimConfig {
  /** Velocity-grid resolution. */
  SIM_RESOLUTION: number;
  /** Dye-grid resolution (higher = sharper milk). */
  DYE_RESOLUTION: number;
  /** Dye fade per second (0 = milk never fades). */
  DENSITY_DISSIPATION: number;
  /** Velocity fade per second. */
  VELOCITY_DISSIPATION: number;
  /** Pressure warm-start retention. */
  PRESSURE: number;
  /** Jacobi pressure iterations. */
  PRESSURE_ITERATIONS: number;
  /** Vorticity confinement strength (swirl). */
  CURL: number;
  /** Splat radius (% of grid, scaled by 1/10000). */
  SPLAT_RADIUS: number;
  /** Stream force. */
  SPLAT_FORCE: number;
  /** Radial fan-out push on impact. */
  RADIAL_PUSH: number;
  /** Cup-tilt body force, x component (normalized −1..1; 0 = level). */
  TILT_X: number;
  /** Cup-tilt body force, y component (normalized −1..1; 0 = level). */
  TILT_Y: number;
  /** Foam absorption in the display composite. */
  FOAM_ABSORPTION: number;
  /** Pitcher height: 0 = low (visible "draw"), 1 = high (invisible "fill"). */
  PITCHER_HEIGHT: number;
  /** Milk edge hardness in the display. */
  MASK_HARDEN: number;
  /** Milk specular intensity. */
  MILK_SPECULAR: number;
  /** Milk specular focus. */
  SPECULAR_POWER: number;
  /** Specular clamp. */
  SPECULAR_CLAMP: number;
  /** Milk opacity. */
  MILK_OPACITY: number;
  /** Crema grain strength. */
  CREMA_STRENGTH: number;
  /** Valley (petal edge) darkening strength. */
  VALLEY_STRENGTH: number;
  /** Pause stepping. */
  PAUSED: boolean;
  /** Rim thickness as a fraction of cup radius. */
  RIM_THICKNESS_FRAC: number;
  /** Ceramic rim color. */
  RIM_COLOR: RGBColor;
  /** Ceramic rim shadow color. */
  RIM_SHADOW_COLOR: RGBColor;
  /** Espresso base color. */
  ESPRESSO_COLOR: RGBColor;
  /** Milk color. */
  MILK_COLOR: RGBColor;
  /** Crema tint color. */
  CREMA_TINT_COLOR: RGBColor;
  /** Warm milk/crema boundary tint. */
  MILK_RIM_COLOR: RGBColor;
  /** Warm specular tint. */
  SPECULAR_TINT_COLOR: RGBColor;
  /** Backdrop outside the cup. */
  CUP_BACKGROUND_COLOR: RGBColor;
}

/** Default config — identical to the PourMyFriends `config` object. */
export const DEFAULT_SIM_CONFIG: SimConfig = {
  SIM_RESOLUTION: 256,
  DYE_RESOLUTION: 512,
  DENSITY_DISSIPATION: 0,
  VELOCITY_DISSIPATION: 0.98,
  PRESSURE: 1,
  PRESSURE_ITERATIONS: 20,
  CURL: 0,
  SPLAT_RADIUS: 5.0,
  SPLAT_FORCE: 60,
  RADIAL_PUSH: 0.25,
  TILT_X: 0,
  TILT_Y: 0,
  FOAM_ABSORPTION: 1.0,
  PITCHER_HEIGHT: 0.05,
  MASK_HARDEN: 0.3,
  MILK_SPECULAR: 0.28,
  SPECULAR_POWER: 48.0,
  SPECULAR_CLAMP: 0.48,
  MILK_OPACITY: 1.0,
  CREMA_STRENGTH: 0.0,
  VALLEY_STRENGTH: 1.0,
  PAUSED: false,
  RIM_THICKNESS_FRAC: 0.04,
  RIM_COLOR: { r: 0.92, g: 0.88, b: 0.82 },
  RIM_SHADOW_COLOR: { r: 0.35, g: 0.28, b: 0.22 },
  ESPRESSO_COLOR: { r: 0.22, g: 0.12, b: 0.05 },
  MILK_COLOR: { r: 1.0, g: 0.98, b: 0.96 },
  CREMA_TINT_COLOR: { r: 0.25, g: 0.15, b: 0.1 },
  MILK_RIM_COLOR: { r: 0.45, g: 0.28, b: 0.12 },
  SPECULAR_TINT_COLOR: { r: 1.0, g: 0.97, b: 0.92 },
  CUP_BACKGROUND_COLOR: { r: 25 / 255, g: 15 / 255, b: 8 / 255 },
};

/**
 * Splat 1/e radius as a fraction of the cup radius, at the default
 * {@link DEFAULT_SIM_CONFIG}.SPLAT_RADIUS. The original PourMyFriends ran
 * full-screen portrait, where the splat (scaled to canvas height) was ~2x
 * larger relative to the cup (scaled to the short edge) than on this square
 * canvas. Sizing splats relative to the cup radius reproduces that look on any
 * aspect. Tune visually against the original (≈ 0.09–0.12).
 */
const SPLAT_CUP_RADIUS_FRACTION = 0.1;

/**
 * Cup-tilt body-force strength (velocity units per second at full tilt). Tuned
 * so a leaning cup nudges the whole pool noticeably without overpowering the
 * pour. Applied across the cup each frame, scaled by `dt` and the normalized
 * `TILT_X`/`TILT_Y`.
 */
const TILT_FORCE = 6.0;

/** Cup geometry in UV space (ellipse so it stays circular under any aspect). */
export interface CupParams {
  /** Cup center in UV. */
  center: [number, number];
  /** Cup radius in UV per axis. */
  radiusUV: [number, number];
  /** Rim band as a fraction of cup radius. */
  rimThicknessFrac: number;
}

/**
 * Compute cup geometry for a viewport (diameter = 85% of min(width, height)).
 * @param width - Viewport width in px.
 * @param height - Viewport height in px.
 * @returns The {@link CupParams}.
 */
export function computeCupParams(width: number, height: number): CupParams {
  const s = Math.min(width, height);
  const radiusPx = 0.5 * 0.85 * s;
  return {
    center: [0.5, 0.5],
    radiusUV: [radiusPx / width, radiusPx / height],
    rimThicknessFrac: 0.04,
  };
}

/** A pending pour stamp queued from pointer/demo input. */
export interface SplatInput {
  /** UV x. */
  x: number;
  /** UV y. */
  y: number;
  /** Velocity x. */
  dx: number;
  /** Velocity y. */
  dy: number;
  /** Touch pressure 0.1–1. */
  pressure: number;
  /** Seconds since the pour began. */
  elapsedTime: number;
  /** Move distance of the originating drag. */
  moveDist: number;
  /** Fraction of the stroke's flow this stamp carries. */
  weight: number;
}

/** WebGL texture format pair. */
interface TextureFormat {
  internalFormat: number;
  format: number;
}

/** A single framebuffer + texture. */
interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (id: number) => number;
}

/** Read/write ping-pong FBO. */
interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

/** Compiled GL program. */
interface GLProgram {
  uniforms: Record<string, WebGLUniformLocation | null>;
  program: WebGLProgram;
  bind: () => void;
}

/** A running simulator instance. */
export interface FluidSimulator {
  /** Clear the cup back to fresh espresso + crema. */
  reset: () => void;
  /** Stop the render loop and release the context loop. */
  destroy: () => void;
}

/** Parameters for {@link createFluidSimulator}. */
interface CreateFluidSimulatorParams {
  /** Target canvas (a WebGL/WebGL2 context is created on it). */
  canvas: HTMLCanvasElement;
  /** Mutable config read live each frame. */
  config: SimConfig;
  /** Pending pour stamps; the engine drains this each frame. */
  splatQueue: SplatInput[];
  /** Returns whether the loop should step/draw (false pauses, e.g. offscreen). */
  isActive: () => boolean;
}

/**
 * Returns whether this device supports the simulator (WebGL + renderable
 * half-float textures). Side-effect free.
 * @returns `true` if supported.
 */
export function supportsFluidSimulator(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl2 = canvas.getContext("webgl2");
    if (gl2) return !!gl2.getExtension("EXT_color_buffer_float");
    const gl = (canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    return (
      !!gl.getExtension("OES_texture_half_float") &&
      !!gl.getExtension("EXT_color_buffer_half_float")
    );
  } catch {
    return false;
  }
}

/**
 * Create and start the latte-art fluid simulator on a canvas. Faithful port of
 * the PourMyFriends pipeline. Throws if WebGL resources can't be created
 * (callers should feature-detect with {@link supportsFluidSimulator}).
 * @param params - Canvas, config, splat queue, and active predicate.
 * @returns A {@link FluidSimulator} handle.
 */
export function createFluidSimulator({
  canvas,
  config,
  splatQueue,
  isActive,
}: CreateFluidSimulatorParams): FluidSimulator {
  const glCtx = (canvas.getContext("webgl2") ||
    canvas.getContext("webgl") ||
    canvas.getContext("experimental-webgl")) as
    | WebGLRenderingContext
    | WebGL2RenderingContext
    | null;
  if (!glCtx) throw new Error("WebGL unavailable");
  const gl = glCtx;

  const isWebGL2 =
    typeof WebGL2RenderingContext !== "undefined" &&
    gl instanceof WebGL2RenderingContext;

  let halfFloatTexType: number;
  let supportLinearFiltering: unknown;
  if (isWebGL2) {
    gl.getExtension("EXT_color_buffer_float");
    supportLinearFiltering = gl.getExtension("OES_texture_float_linear");
    halfFloatTexType = (gl as WebGL2RenderingContext).HALF_FLOAT;
  } else {
    const halfFloat = gl.getExtension("OES_texture_half_float") as {
      HALF_FLOAT_OES: number;
    } | null;
    supportLinearFiltering = gl.getExtension("OES_texture_half_float_linear");
    if (!halfFloat) throw new Error("half-float textures unsupported");
    halfFloatTexType = halfFloat.HALF_FLOAT_OES;
  }

  /** Probe whether an internal/pixel format pair is render-target complete. */
  function supportRenderTextureFormat(
    internalFormat: number,
    format: number,
    type: number,
  ): boolean {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      internalFormat,
      4,
      4,
      0,
      format,
      type,
      null,
    );
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(texture);
    return status === gl.FRAMEBUFFER_COMPLETE;
  }

  /** Resolve a format, falling back R16F → RG16F → RGBA16F as needed. */
  function getSupportedFormat(
    internalFormat: number,
    format: number,
    type: number,
  ): TextureFormat | null {
    if (!supportRenderTextureFormat(internalFormat, format, type)) {
      const gl2 = gl as WebGL2RenderingContext;
      switch (internalFormat) {
        case gl2.R16F:
          return getSupportedFormat(gl2.RG16F, gl2.RG, type);
        case gl2.RG16F:
          return getSupportedFormat(gl2.RGBA16F, gl.RGBA, type);
        default:
          return null;
      }
    }
    return { internalFormat, format };
  }

  let formatRGBA: TextureFormat | null;
  let formatRG: TextureFormat | null;
  let formatR: TextureFormat | null;
  if (isWebGL2) {
    const gl2 = gl as WebGL2RenderingContext;
    formatRGBA = getSupportedFormat(gl2.RGBA16F, gl.RGBA, halfFloatTexType);
    formatRG = getSupportedFormat(gl2.RG16F, gl2.RG, halfFloatTexType);
    formatR = getSupportedFormat(gl2.R16F, gl2.RED, halfFloatTexType);
  } else {
    formatRGBA = getSupportedFormat(gl.RGBA, gl.RGBA, halfFloatTexType);
    formatRG = formatRGBA;
    formatR = formatRGBA;
  }
  if (!formatRGBA || !formatRG || !formatR) {
    throw new Error("no renderable float format");
  }

  let cupParams = computeCupParams(
    gl.drawingBufferWidth || canvas.width || 1,
    gl.drawingBufferHeight || canvas.height || 1,
  );

  const setCupUniforms = (program: GLProgram) => {
    gl.uniform2f(
      program.uniforms.uCupCenter,
      cupParams.center[0],
      cupParams.center[1],
    );
    gl.uniform2f(
      program.uniforms.uCupRadiusUV,
      cupParams.radiusUV[0],
      cupParams.radiusUV[1],
    );
  };

  const setColorUniform = (loc: WebGLUniformLocation | null, c: RGBColor) => {
    gl.uniform3f(loc, c.r, c.g, c.b);
  };

  function compileShader(
    type: number,
    source: string,
    keywords: string[] | null,
  ): WebGLShader {
    const src =
      keywords != null
        ? keywords.map((k) => "#define " + k + "\n").join("") + source
        : source;
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(
        `Shader compile failed: ${gl.getShaderInfoLog(shader) ?? ""}`,
      );
    }
    return shader;
  }

  function createProgram(
    vertexShader: WebGLShader,
    fragmentShader: WebGLShader,
  ): WebGLProgram {
    const program = gl.createProgram()!;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.bindAttribLocation(program, 0, "aPosition");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(
        `Program link failed: ${gl.getProgramInfoLog(program) ?? ""}`,
      );
    }
    return program;
  }

  function getUniforms(
    program: WebGLProgram,
  ): Record<string, WebGLUniformLocation | null> {
    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i)!;
      uniforms[info.name] = gl.getUniformLocation(program, info.name);
    }
    return uniforms;
  }

  let currentGLProgram: GLProgram | null = null;

  function makeProgram(
    vertexShader: WebGLShader,
    fragmentShader: WebGLShader,
  ): GLProgram {
    const program = createProgram(vertexShader, fragmentShader);
    const uniforms = getUniforms(program);
    const result: GLProgram = {
      uniforms,
      program,
      bind() {
        gl.useProgram(program);
        currentGLProgram = result;
      },
    };
    return result;
  }

  const baseVertex = compileShader(gl.VERTEX_SHADER, baseVertexShader, null);
  const splatProgram = makeProgram(
    baseVertex,
    compileShader(gl.FRAGMENT_SHADER, splatShader, null),
  );
  const displayProgram = makeProgram(
    baseVertex,
    compileShader(gl.FRAGMENT_SHADER, displayShader, null),
  );
  const curlProgram = makeProgram(
    baseVertex,
    compileShader(gl.FRAGMENT_SHADER, curlShader, null),
  );
  const vorticityProgram = makeProgram(
    baseVertex,
    compileShader(gl.FRAGMENT_SHADER, vorticityShader, null),
  );
  const divergenceProgram = makeProgram(
    baseVertex,
    compileShader(gl.FRAGMENT_SHADER, divergenceShader, null),
  );
  const scaleProgram = makeProgram(
    baseVertex,
    compileShader(gl.FRAGMENT_SHADER, scaleShader, null),
  );
  const pressureProgram = makeProgram(
    baseVertex,
    compileShader(gl.FRAGMENT_SHADER, pressureShader, null),
  );
  const gradientSubtractProgram = makeProgram(
    baseVertex,
    compileShader(gl.FRAGMENT_SHADER, gradientShader, null),
  );
  const advectionProgram = makeProgram(
    baseVertex,
    compileShader(
      gl.FRAGMENT_SHADER,
      advectionShader,
      supportLinearFiltering ? null : ["MANUAL_FILTERING"],
    ),
  );
  const macCormackProgram = makeProgram(
    baseVertex,
    compileShader(gl.FRAGMENT_SHADER, macCormackShader, null),
  );

  const blit = (() => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]),
      gl.STATIC_DRAW,
    );
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array([0, 1, 2, 0, 2, 3]),
      gl.STATIC_DRAW,
    );
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);
    return (target: FBO | null) => {
      if (target == null) {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      } else {
        gl.viewport(0, 0, target.width, target.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      }
      const texelX = target ? 1.0 / target.width : 1.0 / gl.drawingBufferWidth;
      const texelY = target
        ? 1.0 / target.height
        : 1.0 / gl.drawingBufferHeight;
      const loc = currentGLProgram?.uniforms.uTexelSize;
      if (loc) gl.uniform2f(loc, texelX, texelY);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    };
  })();

  function createFBO(
    w: number,
    h: number,
    internalFormat: number,
    format: number,
    type: number,
    filtering: number,
  ): FBO {
    gl.activeTexture(gl.TEXTURE0);
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtering);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtering);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      internalFormat,
      w,
      h,
      0,
      format,
      type,
      null,
    );
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return {
      texture,
      fbo,
      width: w,
      height: h,
      texelSizeX: 1.0 / w,
      texelSizeY: 1.0 / h,
      attach(id: number) {
        gl.activeTexture(gl.TEXTURE0 + id);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        return id;
      },
    };
  }

  function createDoubleFBO(
    w: number,
    h: number,
    internalFormat: number,
    format: number,
    type: number,
    filtering: number,
  ): DoubleFBO {
    const result: DoubleFBO = {
      width: w,
      height: h,
      texelSizeX: 1.0 / w,
      texelSizeY: 1.0 / h,
      read: createFBO(w, h, internalFormat, format, type, filtering),
      write: createFBO(w, h, internalFormat, format, type, filtering),
      swap() {
        const temp = result.read;
        result.read = result.write;
        result.write = temp;
      },
    };
    return result;
  }

  function getResolution(resolution: number): {
    width: number;
    height: number;
  } {
    let aspectRatio = gl.drawingBufferWidth / gl.drawingBufferHeight;
    if (!isFinite(aspectRatio) || aspectRatio === 0) aspectRatio = 1;
    if (aspectRatio < 1) aspectRatio = 1.0 / aspectRatio;
    const min = Math.round(resolution);
    const max = Math.round(resolution * aspectRatio);
    if (gl.drawingBufferWidth > gl.drawingBufferHeight)
      return { width: max, height: min };
    return { width: min, height: max };
  }

  function clearFBO(target: FBO, r: number, g: number, b: number, a: number) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, target.width, target.height);
    gl.clearColor(r, g, b, a);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  let dye: DoubleFBO;
  let velocity: DoubleFBO;
  let curl: FBO;
  let divergence: FBO;
  let pressure: DoubleFBO;
  let velHat: FBO;
  let velBar: FBO;
  let dyeHat: FBO;
  let dyeBar: FBO;

  function initFramebuffers() {
    const simRes = getResolution(config.SIM_RESOLUTION);
    const dyeRes = getResolution(config.DYE_RESOLUTION);
    const texType = halfFloatTexType;
    const rgba = formatRGBA!;
    const rg = formatRG!;
    const r = formatR!;
    const filtering = supportLinearFiltering ? gl.LINEAR : gl.NEAREST;
    gl.disable(gl.BLEND);

    dye = createDoubleFBO(
      dyeRes.width,
      dyeRes.height,
      rgba.internalFormat,
      rgba.format,
      texType,
      filtering,
    );
    velocity = createDoubleFBO(
      simRes.width,
      simRes.height,
      rg.internalFormat,
      rg.format,
      texType,
      filtering,
    );
    curl = createFBO(
      simRes.width,
      simRes.height,
      r.internalFormat,
      r.format,
      texType,
      gl.NEAREST,
    );
    divergence = createFBO(
      simRes.width,
      simRes.height,
      r.internalFormat,
      r.format,
      texType,
      gl.NEAREST,
    );
    pressure = createDoubleFBO(
      simRes.width,
      simRes.height,
      r.internalFormat,
      r.format,
      texType,
      gl.NEAREST,
    );
    velHat = createFBO(
      simRes.width,
      simRes.height,
      rg.internalFormat,
      rg.format,
      texType,
      filtering,
    );
    velBar = createFBO(
      simRes.width,
      simRes.height,
      rg.internalFormat,
      rg.format,
      texType,
      filtering,
    );
    dyeHat = createFBO(
      dyeRes.width,
      dyeRes.height,
      rgba.internalFormat,
      rgba.format,
      texType,
      filtering,
    );
    dyeBar = createFBO(
      dyeRes.width,
      dyeRes.height,
      rgba.internalFormat,
      rgba.format,
      texType,
      filtering,
    );

    // Prime the cup with a full crema layer (green channel).
    clearFBO(dye.read, 0.0, 1.0, 0.0, 1.0);
    clearFBO(dye.write, 0.0, 1.0, 0.0, 1.0);
  }

  function splat(
    x: number,
    y: number,
    dx: number,
    dy: number,
    color: RGBColor,
    radiusPct: number,
    radialForce: number,
    heightFactor: number,
  ) {
    // Cup-relative splat size (was `radiusPct / 10000.0`, which tied size to
    // canvas height and so shrank on this square canvas vs. the original
    // portrait phone).
    const cupRadiusUV = cupParams.radiusUV[1];
    // Normalize against the DEFAULT (not live config) so the "Pour width"
    // control still scales size: radiusPct ∝ SPLAT_RADIUS, extent ∝ sqrt(radiusPct).
    const sizeScale = Math.sqrt(radiusPct / DEFAULT_SIM_CONFIG.SPLAT_RADIUS);
    const extent = SPLAT_CUP_RADIUS_FRACTION * cupRadiusUV * sizeScale;
    const radius = extent * extent;
    splatProgram.bind();
    gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
    gl.uniform1f(
      splatProgram.uniforms.uAspectRatio,
      gl.drawingBufferWidth / gl.drawingBufferHeight,
    );
    gl.uniform2f(splatProgram.uniforms.uPoint, x, y);
    gl.uniform1f(splatProgram.uniforms.uMaskMode, 0.0);
    gl.uniform1f(splatProgram.uniforms.uHeightFactor, heightFactor);
    setCupUniforms(splatProgram);

    const len = Math.sqrt(dx * dx + dy * dy);
    const pourDirX = len > 0.0001 ? dx / len : 0.0;
    const pourDirY = len > 0.0001 ? dy / len : -1.0;
    gl.uniform2f(splatProgram.uniforms.uPourDir, pourDirX, pourDirY);

    if (radialForce > 0) {
      const scaledRadial = radialForce * (1.0 - 0.6 * heightFactor);
      gl.uniform3f(splatProgram.uniforms.uColor, scaledRadial, 0.0, 0.0);
      gl.uniform1f(splatProgram.uniforms.uRadius, radius * 4.0);
      gl.uniform1f(splatProgram.uniforms.uRadialMode, 1.0);
      blit(velocity.write);
      velocity.swap();
      gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
    }

    const velScale = 1.0 - 0.6 * heightFactor;
    gl.uniform3f(
      splatProgram.uniforms.uColor,
      dx * velScale,
      dy * velScale,
      0.0,
    );
    gl.uniform1f(splatProgram.uniforms.uRadius, radius);
    gl.uniform1f(splatProgram.uniforms.uRadialMode, 0.0);
    blit(velocity.write);
    velocity.swap();

    gl.uniform1i(splatProgram.uniforms.uTarget, dye.read.attach(0));
    gl.uniform3f(splatProgram.uniforms.uColor, color.r, color.g, color.b);
    gl.uniform1f(splatProgram.uniforms.uMaskMode, 1.0);
    blit(dye.write);
    dye.swap();
  }

  function applyInputs() {
    const maxSplatsPerFrame = Math.min(
      8,
      Math.max(2, Math.ceil(splatQueue.length / 4)),
    );
    const heightFactor = config.PITCHER_HEIGHT;
    let processed = 0;
    while (splatQueue.length > 0 && processed < maxSplatsPerFrame) {
      const s = splatQueue.shift()!;
      const flowRate = 1.0 + Math.min(0.5, s.elapsedTime * 0.1);
      const pressureScale = 0.7 + 0.3 * s.pressure;
      const radiusPct = config.SPLAT_RADIUS / (flowRate * pressureScale);
      const radialForce =
        (config.RADIAL_PUSH / (flowRate * pressureScale)) * s.weight;
      splat(
        s.x,
        s.y,
        s.dx * s.weight,
        s.dy * s.weight,
        config.MILK_COLOR,
        radiusPct,
        radialForce,
        heightFactor,
      );
      processed++;
    }
  }

  /**
   * Apply the cup-tilt body force: a gentle, cup-wide directional velocity that
   * makes the pool (and the pattern in it) lean the way the cup is tilted.
   * Reuses the velocity-only path of the splat shader — no dye is deposited.
   * @param dt - Frame delta in seconds.
   */
  function applyTilt(dt: number) {
    if (config.TILT_X === 0 && config.TILT_Y === 0) return;
    const extent = cupParams.radiusUV[1] * 0.9;
    const radius = extent * extent;
    const force = TILT_FORCE * dt;
    splatProgram.bind();
    gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
    gl.uniform1f(
      splatProgram.uniforms.uAspectRatio,
      gl.drawingBufferWidth / gl.drawingBufferHeight,
    );
    gl.uniform2f(
      splatProgram.uniforms.uPoint,
      cupParams.center[0],
      cupParams.center[1],
    );
    gl.uniform1f(splatProgram.uniforms.uMaskMode, 0.0);
    gl.uniform1f(splatProgram.uniforms.uRadialMode, 0.0);
    gl.uniform1f(splatProgram.uniforms.uHeightFactor, 0.0);
    gl.uniform2f(splatProgram.uniforms.uPourDir, 0.0, -1.0);
    gl.uniform3f(
      splatProgram.uniforms.uColor,
      config.TILT_X * force,
      config.TILT_Y * force,
      0.0,
    );
    gl.uniform1f(splatProgram.uniforms.uRadius, radius);
    setCupUniforms(splatProgram);
    blit(velocity.write);
    velocity.swap();
  }

  function drawDisplay() {
    displayProgram.bind();
    const u = displayProgram.uniforms;
    gl.uniform1i(u.uTexture, dye.read.attach(0));
    setColorUniform(u.uEspresso, config.ESPRESSO_COLOR);
    setColorUniform(u.uMilk, config.MILK_COLOR);
    setColorUniform(u.uCremaTint, config.CREMA_TINT_COLOR);
    setColorUniform(u.uMilkRim, config.MILK_RIM_COLOR);
    setColorUniform(u.uSpecularTint, config.SPECULAR_TINT_COLOR);
    setColorUniform(u.uCupBackground, config.CUP_BACKGROUND_COLOR);
    setColorUniform(u.uRimColor, config.RIM_COLOR);
    setColorUniform(u.uRimShadowColor, config.RIM_SHADOW_COLOR);
    gl.uniform1f(u.uMilkOpacity, config.MILK_OPACITY);
    gl.uniform1f(u.uValleyStrength, config.VALLEY_STRENGTH);
    gl.uniform1f(u.uCremaStrength, config.CREMA_STRENGTH);
    gl.uniform1f(u.uMilkSpecular, config.MILK_SPECULAR);
    gl.uniform1f(u.uSpecularPower, config.SPECULAR_POWER);
    gl.uniform1f(u.uMaskHarden, config.MASK_HARDEN);
    gl.uniform1f(u.uFoamAbsorption, config.FOAM_ABSORPTION);
    gl.uniform1f(u.uSpecularClamp, config.SPECULAR_CLAMP);
    gl.uniform2f(u.uDyeTexelSize, dye.texelSizeX, dye.texelSizeY);
    gl.uniform1f(u.uRimThicknessFrac, cupParams.rimThicknessFrac);
    gl.uniform1f(u.uAspect, gl.drawingBufferWidth / gl.drawingBufferHeight);
    setCupUniforms(displayProgram);
    blit(null);
  }

  function advectMacCormack(
    source: FBO,
    dst: FBO,
    hat: FBO,
    bar: FBO,
    dstTexelSize: [number, number],
    dissipation: number,
    dt: number,
  ) {
    advectionProgram.bind();
    setCupUniforms(advectionProgram);
    gl.uniform2f(
      advectionProgram.uniforms.uVelTexelSize,
      velocity.texelSizeX,
      velocity.texelSizeY,
    );
    if (!supportLinearFiltering)
      gl.uniform2f(
        advectionProgram.uniforms.uDyeTexelSize,
        dstTexelSize[0],
        dstTexelSize[1],
      );

    gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(advectionProgram.uniforms.uSource, source.attach(1));
    gl.uniform1f(advectionProgram.uniforms.uDt, dt);
    gl.uniform1f(advectionProgram.uniforms.uDissipation, 0.0);
    blit(hat);

    gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(advectionProgram.uniforms.uSource, hat.attach(1));
    gl.uniform1f(advectionProgram.uniforms.uDt, -dt);
    gl.uniform1f(advectionProgram.uniforms.uDissipation, 0.0);
    blit(bar);

    macCormackProgram.bind();
    setCupUniforms(macCormackProgram);
    gl.uniform2f(
      macCormackProgram.uniforms.uVelTexelSize,
      velocity.texelSizeX,
      velocity.texelSizeY,
    );
    gl.uniform1i(macCormackProgram.uniforms.uField, source.attach(0));
    gl.uniform1i(macCormackProgram.uniforms.uVelocity, velocity.read.attach(1));
    gl.uniform1i(macCormackProgram.uniforms.uHat, hat.attach(2));
    gl.uniform1i(macCormackProgram.uniforms.uBar, bar.attach(3));
    gl.uniform1f(macCormackProgram.uniforms.uDt, dt);
    gl.uniform1f(macCormackProgram.uniforms.uDissipation, dissipation);
    blit(dst);
  }

  function step(dt: number) {
    gl.disable(gl.BLEND);

    // Cup tilt is injected before the pressure projection so it's made
    // incompressible like any other force in the velocity field.
    applyTilt(dt);

    if (config.CURL !== 0) {
      curlProgram.bind();
      gl.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
      setCupUniforms(curlProgram);
      blit(curl);

      vorticityProgram.bind();
      gl.uniform1i(
        vorticityProgram.uniforms.uVelocity,
        velocity.read.attach(0),
      );
      gl.uniform1i(vorticityProgram.uniforms.uCurl, curl.attach(1));
      gl.uniform1f(vorticityProgram.uniforms.uCurlStrength, config.CURL);
      gl.uniform1f(vorticityProgram.uniforms.uDt, dt);
      setCupUniforms(vorticityProgram);
      blit(velocity.write);
      velocity.swap();
    }

    divergenceProgram.bind();
    gl.uniform1i(divergenceProgram.uniforms.uVelocity, velocity.read.attach(0));
    setCupUniforms(divergenceProgram);
    blit(divergence);

    scaleProgram.bind();
    gl.uniform1i(scaleProgram.uniforms.uSource, pressure.read.attach(0));
    gl.uniform1f(scaleProgram.uniforms.uValue, config.PRESSURE);
    blit(pressure.write);
    pressure.swap();

    pressureProgram.bind();
    setCupUniforms(pressureProgram);
    gl.uniform1i(pressureProgram.uniforms.uDivergence, divergence.attach(0));
    for (let i = 0; i < config.PRESSURE_ITERATIONS; i++) {
      gl.uniform1i(pressureProgram.uniforms.uPressure, pressure.read.attach(1));
      blit(pressure.write);
      pressure.swap();
    }

    gradientSubtractProgram.bind();
    setCupUniforms(gradientSubtractProgram);
    gl.uniform1i(
      gradientSubtractProgram.uniforms.uPressure,
      pressure.read.attach(0),
    );
    gl.uniform1i(
      gradientSubtractProgram.uniforms.uVelocity,
      velocity.read.attach(1),
    );
    blit(velocity.write);
    velocity.swap();

    advectMacCormack(
      velocity.read,
      velocity.write,
      velHat,
      velBar,
      [velocity.texelSizeX, velocity.texelSizeY],
      config.VELOCITY_DISSIPATION,
      dt,
    );
    velocity.swap();

    advectMacCormack(
      dye.read,
      dye.write,
      dyeHat,
      dyeBar,
      [dye.texelSizeX, dye.texelSizeY],
      config.DENSITY_DISSIPATION,
      dt,
    );
    dye.swap();
  }

  // Keep the square drawing buffer in sync with the CSS box.
  function resizeCanvas(): boolean {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const side = Math.max(
      1,
      Math.round(Math.min(rect.width, rect.height) * dpr),
    );
    if (canvas.width !== side || canvas.height !== side) {
      canvas.width = side;
      canvas.height = side;
      cupParams = computeCupParams(side, side);
      return true;
    }
    return false;
  }

  resizeCanvas();
  initFramebuffers();

  let lastUpdateTime =
    typeof performance !== "undefined" ? performance.now() : Date.now();
  function calcDeltaTime(): number {
    const now =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    let dt = (now - lastUpdateTime) / 1000;
    dt = Math.min(dt, 0.033);
    lastUpdateTime = now;
    return dt;
  }

  let cancelled = false;
  let raf = 0;
  function update() {
    if (cancelled) return;
    const dt = calcDeltaTime();
    if (isActive()) {
      resizeCanvas();
      applyInputs();
      if (!config.PAUSED) step(dt);
      drawDisplay();
    }
    raf = requestAnimationFrame(update);
  }
  raf = requestAnimationFrame(update);

  return {
    reset() {
      clearFBO(dye.read, 0.0, 1.0, 0.0, 1.0);
      clearFBO(dye.write, 0.0, 1.0, 0.0, 1.0);
      clearFBO(velocity.read, 0, 0, 0, 1);
      clearFBO(velocity.write, 0, 0, 0, 1);
      clearFBO(pressure.read, 0, 0, 0, 1);
      clearFBO(pressure.write, 0, 0, 0, 1);
    },
    destroy() {
      cancelled = true;
      cancelAnimationFrame(raf);
      const lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
    },
  };
}

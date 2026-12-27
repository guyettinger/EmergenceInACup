import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import {
  createStreamState,
  DEFAULT_STREAM_PARAMS,
  STEP_SECONDS,
  stepStream,
  type HandInput,
  type StreamCommand,
  type StreamParams,
} from "../stream";

/** The values v6 passes to one shader pass, by uniform name. */
type Uniforms = Record<string, number | number[]>;

/** What v6 sends to the graphics card in one step. */
export interface V6Step {
  /** Cup fullness after the step, 0 to 1. */
  fill: number;
  /** Values for the flow pass. */
  force: Uniforms;
  /** Values for each surface pass, in order. */
  dye: Uniforms[];
}

interface V6Hand {
  x: number;
  y: number;
  d: number;
}

interface V6 {
  P: Record<string, number>;
  step(hand: V6Hand): void;
  two(): V6Hand[];
  fill(): number;
}

interface LoggedPass {
  name: string;
  uniforms: Uniforms;
}

const html = readFileSync(
  join(process.cwd(), "docs/superpowers/reference/pour-v6.html"),
  "utf8",
);

function cut(from: string, to: string): string {
  const start = html.indexOf(from);
  const end = html.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`v6 marker missing: ${from}`);
  return html.slice(start, end);
}

// v6's own source, with WebGL replaced by a log of what each pass was given.
const source =
  cut("const P={", "const c=document") +
  "const DT=1/60,HALF=1.06,DN=1024;const V={swap(){}},R=V,D=V,dv=0;" +
  "const run=(name,out,textures,uniforms)=>log.push({name,uniforms});" +
  cut("let fill=0", "function empty") +
  cut("const ss=", "const draw=") +
  cut("const two=", "function white") +
  "return {P,step,two,fill:()=>fill};";

function loadV6(log: LoggedPass[]): V6 {
  return new Function("log", source)(log) as V6;
}

/**
 * Runs v6's own step function on a series of hand positions.
 * @param hands - One hand position per step.
 * @param params - Values to change from v6's defaults.
 * @returns What v6 sent to the graphics card at each step.
 */
export function runV6(
  hands: readonly HandInput[],
  params: Partial<StreamParams> = {},
): V6Step[] {
  const log: LoggedPass[] = [];
  const v6 = loadV6(log);
  Object.assign(v6.P, params);
  return hands.map((hand) => {
    log.length = 0;
    v6.step({ x: hand.x, y: hand.y, d: hand.down ? 1 : 0 });
    const force = log.find((pass) => pass.name === "force");
    if (!force) throw new Error("v6 ran no flow pass");
    return {
      fill: v6.fill(),
      force: force.uniforms,
      dye: log.filter((p) => p.name === "dye").map((p) => p.uniforms),
    };
  });
}

/** v6's default values, read from its source. */
export function v6Params(): Record<string, number> {
  return loadV6([]).P;
}

/** The hand positions behind v6's "Scripted rosetta" button. */
export function v6Script(): HandInput[] {
  return loadV6([])
    .two()
    .map(({ x, y, d }) => ({ x, y, down: d === 1 }));
}

/** Lays a command out the way v6 passes the same step to its shaders. */
function asV6(fill: number, command: StreamCommand): V6Step {
  return {
    fill,
    force: {
      uA: [...command.at],
      uB: [...command.wakeFrom],
      uC: command.wakePull,
      uL: command.reach,
      uQ: command.flow,
      uS: command.sourceRadius,
      dt: STEP_SECONDS,
      uK: command.drag,
      uF: [...command.force],
      uW: command.forceRadius,
    },
    dye: command.moves.map((move) => ({
      uL: command.reach,
      uB: [...move.wakeFrom],
      uA: [...move.at],
      uQ: command.flow,
      uS: command.sourceRadius,
      uM: command.lineAmount,
      uN: [...command.lineSide],
      uW: command.lineWidth,
      dt: STEP_SECONDS / command.moves.length,
      uK: 3,
      uT: command.lighten,
    })),
  };
}

function flatten(step: V6Step): Map<string, number> {
  const values = new Map([["fill", step.fill]]);
  [step.force, ...step.dye].forEach((uniforms, pass) => {
    for (const [name, value] of Object.entries(uniforms)) {
      [value].flat().forEach((v, i) => values.set(`${pass}.${name}.${i}`, v));
    }
  });
  return values;
}

/**
 * Asserts that `stepStream` and v6 agree on every value at every step.
 * @param hands - One hand position per step.
 * @param params - Values to change from the defaults.
 */
export function expectSameAsV6(
  hands: readonly HandInput[],
  params: Partial<StreamParams> = {},
): void {
  const reference = runV6(hands, params);
  let state = createStreamState();
  hands.forEach((hand, i) => {
    const next = stepStream({
      state,
      hand,
      params: { ...DEFAULT_STREAM_PARAMS, ...params },
    });
    state = next.state;
    const actual = flatten(asV6(state.fill, next.command));
    const expected = flatten(reference[i]);
    expect([...actual.keys()].sort(), `step ${i}: passes`).toEqual(
      [...expected.keys()].sort(),
    );
    for (const [name, value] of expected) {
      const got = actual.get(name) ?? NaN;
      // Checked by hand first: one expect() per value is slow at this volume.
      if (!(Math.abs(got - value) < 5e-10)) {
        expect(got, `step ${i}: ${name}`).toBeCloseTo(value, 9);
      }
    }
  });
}

import { describe, expect, it } from "vitest";
import { scriptedRosetta } from "./pour-recording";
import { createPourSession, type PourSnapshot } from "./pour-session";
import {
  DEFAULT_STREAM_PARAMS,
  type StreamCommand,
  type StreamParams,
} from "./stream";

const FRAME = 1000 / 60;

/** A session on a surface that only notes what it was asked to do. */
function setUp() {
  const calls = { commands: [] as StreamCommand[], empties: 0, draws: 0 };
  const settings: { params: StreamParams } = {
    params: { ...DEFAULT_STREAM_PARAMS },
  };
  const session = createPourSession({
    surface: {
      empty: () => {
        calls.empties += 1;
        calls.commands = [];
      },
      step: (command) => calls.commands.push(command),
      draw: () => {
        calls.draws += 1;
      },
    },
    getParams: () => settings.params,
  });
  let now = 0;
  const run = (frames: number): PourSnapshot => {
    let snapshot = session.frame((now += FRAME));
    for (let i = 1; i < frames; i++) snapshot = session.frame((now += FRAME));
    return snapshot;
  };
  /** Swings from side to side while pouring. */
  const swing = (frames: number) => {
    session.press(0, 0);
    for (let i = 0; i < frames; i++) {
      session.move(0.3 * Math.sin(i / 8), i / 1000);
      run(1);
    }
    session.release();
  };
  return { session, calls, settings, run, swing };
}

const DEMO_STEPS = scriptedRosetta().length;

describe("live pours", () => {
  it("pour while held still", () => {
    const { session, calls, run } = setUp();
    session.press(0, -0.2);
    const { status, fill } = run(240);
    expect(status).toBe("Foam is on the surface");
    expect(fill).toBeGreaterThan(0.3);
    expect(calls.commands.at(-1)?.flow).toBeGreaterThan(0);
  });

  it("stop when released", () => {
    const { session, calls, run } = setUp();
    session.press(0, -0.2);
    run(240);
    session.release();
    run(2);
    expect(calls.commands.at(-1)?.flow).toBe(0);
  });

  it.each([false, true])(
    "end when the cup is full, then rest (steadied: %s)",
    (steady) => {
      const { session, calls, run } = setUp();
      session.setSteady(steady);
      session.press(0, 0);
      let frames = 0;
      while (run(1).fill < 1 && frames < 3000) frames += 1;
      expect(frames).toBeLessThan(3000);
      expect(session.isPouring()).toBe(false);
      run(700);
      const { draws } = calls;
      const steps = session.recording("full")?.hands.length;
      run(300);
      expect(calls.draws).toBe(draws);
      expect(session.recording("full")?.hands).toHaveLength(steps ?? -1);
    },
  );

  it("empty the cup when they interrupt the demo", () => {
    const { session, calls, run } = setUp();
    session.playDemo();
    run(200);
    session.press(0, 0);
    const { mode, fill } = run(3);
    expect(mode).toBe("live");
    expect(fill).toBeLessThan(0.01);
    expect(calls.empties).toBe(2);
  });

  it("empty the cup after the demo has finished", () => {
    const { session, run } = setUp();
    session.playDemo();
    run(DEMO_STEPS + 50);
    session.press(0, 0);
    expect(run(3).fill).toBeLessThan(0.01);
  });

  it("continue in the same cup on a second press", () => {
    const { session, calls, run } = setUp();
    session.press(0, 0);
    const first = run(100).fill;
    session.release();
    run(10);
    session.press(0.2, 0);
    expect(run(10).fill).toBeGreaterThan(first);
    expect(calls.empties).toBe(0);
  });

  it("ignore a press during a press", () => {
    const { session, calls, run } = setUp();
    session.press(0.1, 0);
    run(5);
    session.press(-0.5, 0);
    run(5);
    expect(calls.commands.at(-1)?.at).toEqual([0.1, 0]);
  });
});

describe("replay", () => {
  it("sends the same commands as the live pour", () => {
    const { session, calls, run, swing } = setUp();
    swing(200);
    run(30);
    swing(100);
    run(20);
    const live = calls.commands;
    session.replay();
    run(live.length + 1);
    expect(calls.commands).toEqual(live);
  });

  it("matches across a gap long enough to stop the simulation", () => {
    const { session, calls, run, swing } = setUp();
    swing(200);
    run(2000);
    swing(100);
    const live = calls.commands;
    session.replay();
    run(live.length + 1);
    expect(calls.commands).toEqual(live);
  });

  it("uses the settings as they are now", () => {
    const { session, calls, settings, run, swing } = setUp();
    swing(100);
    const live = calls.commands.at(50);
    settings.params = { ...settings.params, push: 3 };
    session.replay();
    run(60);
    expect(calls.commands.at(50)?.at).toEqual(live?.at);
    expect(calls.commands.at(50)?.force).not.toEqual(live?.force);
  });

  it("is offered only when there is a pour", () => {
    const { session, run, swing } = setUp();
    session.playDemo();
    expect(run(10).canReplay).toBe(false);
    swing(10);
    expect(run(1).canReplay).toBe(true);
    session.playDemo();
    expect(run(1).canReplay).toBe(true);
    session.reset();
    expect(run(1).canReplay).toBe(false);
  });
});

describe("a steadied pour", () => {
  it("moves the stream gradually to where the mouse jumped", () => {
    const { session, calls, run } = setUp();
    session.setSteady(true);
    session.press(0, 0);
    run(5);
    session.move(0.3, 0);
    run(1);
    expect(calls.commands.at(-1)?.at[0]).toBeGreaterThan(0);
    expect(calls.commands.at(-1)?.at[0]).toBeLessThan(0.15);
    run(60);
    expect(calls.commands.at(-1)?.at[0]).toBeCloseTo(0.3, 3);
  });

  it("replays with the same commands", () => {
    const { session, calls, run, swing } = setUp();
    session.setSteady(true);
    swing(200);
    run(30);
    swing(100);
    run(20);
    const live = calls.commands;
    session.replay();
    run(live.length + 1);
    expect(calls.commands).toEqual(live);
  });

  it("starts where the next press lands, even before the last one settles", () => {
    const { session, calls, run } = setUp();
    session.setSteady(true);
    session.press(-0.5, 0);
    run(240);
    session.move(0.2, 0);
    run(2);
    session.release();
    run(1);
    expect(calls.commands.at(-1)?.flow).toBeGreaterThan(0);
    session.press(0.6, 0.3);
    const before = calls.commands.length;
    run(3);
    const pours = calls.commands.slice(before).filter(({ flow }) => flow > 0);
    expect(pours.length).toBeGreaterThan(0);
    for (const { moves } of pours) {
      for (const { at, wakeFrom } of moves) {
        expect(at).toEqual([0.6, 0.3]);
        expect(wakeFrom[0]).toBeCloseTo(0.6, 10);
      }
    }
  });

  it("does not carry on after the cup is reset or hidden", () => {
    for (const stop of ["reset", "hide"] as const) {
      const { session, calls, run } = setUp();
      session.setSteady(true);
      session.press(0, 0);
      run(240);
      session.move(0.8, 0);
      run(2);
      if (stop === "reset") session.reset();
      else session.setVisible(false);
      session.setVisible(true);
      const before = calls.commands.length;
      run(20);
      const after = calls.commands.slice(before);
      expect(after.every((command) => command.flow === 0)).toBe(true);
    }
  });
});

describe("leaving and coming back", () => {
  it("ends a live pour", () => {
    const { session, calls, run } = setUp();
    session.press(0, 0);
    run(240);
    session.setVisible(false);
    run(10);
    session.setVisible(true);
    session.move(0.2, 0);
    run(5);
    expect(calls.commands.at(-1)?.flow).toBe(0);
  });

  it("pauses the demo, which then carries on", () => {
    const whole = setUp();
    whole.session.playDemo();
    whole.run(DEMO_STEPS + 1);

    const paused = setUp();
    paused.session.playDemo();
    paused.run(301);
    paused.session.setVisible(false);
    paused.run(500);
    expect(paused.calls.commands).toHaveLength(300);
    paused.session.setVisible(true);
    paused.run(DEMO_STEPS - 300 + 1);
    expect(paused.calls.commands).toEqual(whole.calls.commands);
  });

  it("does nothing while hidden", () => {
    const { session, calls, run } = setUp();
    session.playDemo();
    session.setVisible(false);
    run(20);
    expect(calls.draws).toBe(0);
    expect(calls.commands).toHaveLength(0);
  });
});

describe("resting", () => {
  it("stops ten seconds after the last pour and wakes on a press", () => {
    const { session, calls, run, swing } = setUp();
    swing(100);
    run(1000);
    const steps = calls.commands.length;
    const draws = calls.draws;
    expect(steps).toBeLessThan(705);
    run(500);
    expect(calls.commands).toHaveLength(steps);
    expect(calls.draws).toBe(draws);
    session.press(0, 0);
    run(5);
    expect(calls.commands.length).toBeGreaterThan(steps);
  });

  it("redraws when only the leaf lines change", () => {
    const { calls, settings, run } = setUp();
    run(5);
    const draws = calls.draws;
    settings.params = { ...settings.params, shade: 0.1 };
    run(5);
    expect(calls.draws).toBe(draws + 1);
  });
});

describe("recording", () => {
  it("is null before a live pour", () => {
    const { session, run } = setUp();
    session.playDemo();
    run(10);
    expect(session.recording("none")).toBeNull();
  });

  it("holds the hand and the settings", () => {
    const { session, swing } = setUp();
    swing(50);
    const saved = session.recording("mine");
    expect(saved?.name).toBe("mine");
    expect(saved?.params).toEqual(DEFAULT_STREAM_PARAMS);
    expect(saved?.hands.filter((hand) => hand.down).length).toBe(49);
  });
});

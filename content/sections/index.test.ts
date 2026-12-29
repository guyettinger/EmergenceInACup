import { describe, expect, it } from "vitest";
import { SECTIONS } from "./index";

describe("simulator copy", () => {
  const simulator = SECTIONS.simulator.body.map((p) => p.text).join(" ");
  const recap = SECTIONS.recap.body.map((p) => p.text).join(" ");

  it("does not claim the pattern is pure physics", () => {
    expect(`${simulator} ${recap}`).not.toMatch(/not from a script/);
    expect(simulator).toMatch(/rules tuned by eye to match a real pour/);
  });

  it("says milk temperature is simplified", () => {
    expect(simulator).toMatch(/temperature is simplified/);
  });

  it("names the controls the simulator has, and none it doesn't", () => {
    expect(simulator).toMatch(/Flow rate.*pour speed.*milk temperature/);
    expect(simulator).not.toMatch(/height|angle/);
  });
});

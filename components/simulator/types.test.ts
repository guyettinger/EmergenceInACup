import { describe, expect, it } from "vitest";
import { DEFAULT_STREAM_PARAMS } from "./stream";
import {
  DEFAULT_POUR_SETTINGS,
  FINE_TUNE_SPECS,
  POUR_SPECS,
  toStreamParams,
} from "./types";

describe("toStreamParams", () => {
  it("gives v6's values by default", () => {
    expect(toStreamParams(DEFAULT_POUR_SETTINGS)).toEqual(
      DEFAULT_STREAM_PARAMS,
    );
  });

  it.each([
    [50, 2.4],
    [60, 1.2],
    [70, 0.6],
  ])("makes milk at %i °C settle at a rate of %f", (milkTemperature, drag) => {
    const params = toStreamParams({
      ...DEFAULT_POUR_SETTINGS,
      milkTemperature,
    });
    expect(params.drag).toBeCloseTo(drag, 10);
  });

  it("keeps values inside the slider ranges", () => {
    const params = toStreamParams({
      flowRate: 9,
      pourSpeed: -4,
      milkTemperature: 500,
      leafLines: 7,
      heartSplit: 7,
    });
    expect(params).toMatchObject({ flow: 0.3, push: 0, shade: 2, split: 3 });
    expect(params.drag).toBeCloseTo(0.6, 10);
  });

  it("has one slider for every setting", () => {
    const keys = [...POUR_SPECS, ...FINE_TUNE_SPECS].map((spec) => spec.key);
    expect(keys.sort()).toEqual(Object.keys(DEFAULT_POUR_SETTINGS).sort());
  });
});

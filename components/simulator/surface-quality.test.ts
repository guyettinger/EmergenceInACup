import { describe, expect, it } from "vitest";
import { createSurfaceQuality } from "./surface-quality";

/** Feeds frames whose length depends on the size in use; returns each change. */
function play(frameMs: (size: number, frame: number) => number, frames = 600) {
  const quality = createSurfaceQuality();
  const changes: number[] = [];
  let size = 1024;
  for (let i = 0; i < frames; i++) {
    const next = quality.sample(frameMs(size, i));
    if (next !== null) {
      size = next;
      changes.push(next);
    }
  }
  return changes;
}

describe("createSurfaceQuality", () => {
  it("stays sharp on a fast device", () => {
    expect(play(() => 16.7)).toEqual([]);
  });

  it("drops one size at a time while each drop helps", () => {
    expect(play((size) => ({ 1024: 45, 768: 30 })[size] ?? 21)).toEqual([
      768, 512,
    ]);
  });

  it("ignores single slow frames", () => {
    expect(play((_size, i) => (i % 20 === 0 ? 100 : 16.7))).toEqual([]);
  });

  it("goes back up for good when a drop doesn't help", () => {
    expect(play(() => 33.3)).toEqual([768, 1024]);
  });

  it("stays sharp after one slow second while the page loads", () => {
    expect(play((_size, i) => (i < 60 ? 24 : 16.7))).toEqual([]);
  });

  it("ignores the gap after a pause", () => {
    expect(play((_size, i) => (i % 2 === 0 ? 16.7 : 5000))).toEqual([]);
  });
});

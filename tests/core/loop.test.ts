import { describe, expect, it } from "vitest";
import { FixedStepClock } from "../../src/core/loop";

describe("FixedStepClock", () => {
  it("produces the same step count for the same total time regardless of chunking", () => {
    const counts = [4, 8, 10, 20, 25, 50].map((chunk) => {
      const clock = new FixedStepClock(() => undefined);
      for (let elapsed = 0; elapsed < 1000; elapsed += chunk) clock.advance(Math.min(chunk, 1000 - elapsed));
      return clock.frame;
    });
    expect(new Set(counts).size).toBe(1);
    expect(counts[0]).toBe(60);
  });

  it("clamps a long stall to five simulation steps", () => {
    const clock = new FixedStepClock(() => undefined);
    expect(clock.advance(1000)).toBe(5);
    expect(clock.frame).toBe(5);
  });

  it("advances the frame once for each manual step", () => {
    const frames: number[] = [];
    const clock = new FixedStepClock((frame) => frames.push(frame));
    clock.step();
    clock.step();
    expect(frames).toEqual([1, 2]);
  });
});

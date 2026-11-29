import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../src/core/rng";

describe("mulberry32", () => {
  it("produces identical sequences for identical seeds", () => {
    const first = mulberry32(12345);
    const second = mulberry32(12345);
    expect(Array.from({ length: 20 }, () => first.next())).toEqual(Array.from({ length: 20 }, () => second.next()));
  });

  it("keeps integer picks inside the inclusive range", () => {
    const rng = mulberry32(9);
    for (let index = 0; index < 100; index += 1) {
      const value = rng.int(3, 7);
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThanOrEqual(7);
    }
  });
});

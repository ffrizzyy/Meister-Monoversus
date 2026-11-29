import { describe, expect, it } from "vitest";
import { snapDisplayScale } from "../../src/core/constants";

describe("display scaling", () => {
  it("uses half-step physical scales below 2x", () => {
    expect([0.5, 0.75, 1, 1.25, 1.5, 1.75, 1.999].map(snapDisplayScale)).toEqual([0.5, 0.5, 1, 1, 1.5, 1.5, 1.5]);
  });

  it("uses integer physical scales at and above 2x", () => {
    expect([2, 2.1, 2.9, 3, 5.75].map(snapDisplayScale)).toEqual([2, 2, 2, 3, 5]);
  });
});

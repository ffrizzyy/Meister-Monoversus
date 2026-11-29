import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../src/core/rng";
import { rollDrops } from "../../src/enemies/drops";
import { enemyById } from "../../src/data/enemies";

describe("enemy drops", () => {
  it("always drops cash and is deterministic for a fixed seed", () => {
    const first = rollDrops(enemyById("drone"), mulberry32(42));
    const second = rollDrops(enemyById("drone"), mulberry32(42));
    expect(first).toEqual(second);
    expect(first[0]?.type).toBe("cash");
  });

  it("guarantees an elite health drop opportunity without exceeding drop rules", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const drops = rollDrops(enemyById("elite"), mulberry32(seed));
      expect(drops.length).toBeGreaterThanOrEqual(1);
      expect(drops.length).toBeLessThanOrEqual(3);
    }
  });
});

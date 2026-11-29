import { describe, expect, it } from "vitest";
import { comboScale, decayHitstun, scaledDamage } from "../../src/combat/combo";
import { hurtbox, worldHitbox } from "../../src/combat/hit";
import { isActive, moveDuration, overlaps } from "../../src/combat/moves";
import { addMeter, clampMeter, spendMeter } from "../../src/combat/meter";
import { testMove } from "./fixtures";

describe("frame data and collision", () => {
  it("activates hitboxes on exactly [startup, startup + active)", () => {
    const move = testMove();
    expect([0, 1, 2, 3, 4, 5].map((frame) => isActive(move, frame))).toEqual([false, false, true, true, false, false]);
    expect(moveDuration(move)).toBe(8);
  });

  it("mirrors hitboxes with facing and detects hurtbox overlap", () => {
    const move = testMove();
    const right = worldHitbox(move, 0, 0, 0, 1, 2);
    const left = worldHitbox(move, 0, 0, 0, -1, 2);
    expect(right).toEqual({ x: 10, y: -40, w: 30, h: 20 });
    expect(left).toEqual({ x: -40, y: -40, w: 30, h: 20 });
    expect(overlaps(right!, hurtbox(25, 0, false))).toBe(true);
    expect(worldHitbox(move, 0, 0, 0, 1, 1)).toBeNull();
  });
});

describe("combat scaling and meter", () => {
  it("uses 100/90/80/70 percent scaling and a 40 percent floor", () => {
    expect([0, 1, 2, 3, 4, 20].map(comboScale)).toEqual([1, 0.9, 0.8, 0.7, 0.6, 0.4]);
    expect(scaledDamage(11, 1)).toBe(10);
    expect(decayHitstun(12, 20)).toBeLessThan(12);
  });

  it("clamps meter between zero and 100", () => {
    expect(addMeter(98, 7)).toBe(100);
    expect(spendMeter(3, 8)).toBe(0);
    expect(clampMeter(-10)).toBe(0);
  });
});

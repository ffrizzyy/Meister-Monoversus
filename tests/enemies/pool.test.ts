import { describe, expect, it } from "vitest";
import { AlienPool } from "../../src/enemies/pool";

describe("AlienPool", () => {
  it("resets per-life death bookkeeping when a pooled alien is reused", () => {
    const pool = new AlienPool(1);
    const first = pool.spawn("drone", 10);
    expect(first).not.toBeNull();
    first!.state = "dead";
    first!.killCounted = true;
    pool.release(first!);

    const second = pool.spawn("drone", 100);
    expect(second).toBe(first);
    expect(second?.id).toBe(first?.id);
    expect(second?.killCounted).toBe(false);
    expect(second?.state).toBe("idle");
  });
});

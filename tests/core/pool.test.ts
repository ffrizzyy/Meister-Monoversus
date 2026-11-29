import { describe, expect, it } from "vitest";
import { FixedPool } from "../../src/core/pool";

describe("FixedPool", () => {
  it("acquires and releases objects without growing", () => {
    const pool = new FixedPool(2, () => ({ active: false }));
    const first = pool.acquire();
    const second = pool.acquire();
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(pool.acquire()).toBeNull();
    expect(pool.active).toBe(2);
    if (first) pool.release(first);
    expect(pool.active).toBe(1);
    expect(pool.acquire()).toBe(first);
    expect(pool.capacity).toBe(2);
  });
});

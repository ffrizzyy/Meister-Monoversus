import { describe, expect, it } from "vitest";
import { SpatialGrid } from "../../src/enemies/grid";
import { separateAliens } from "../../src/enemies/ai";
import { AlienPool } from "../../src/enemies/pool";
import { LiteCombatant } from "../../src/combat/lite";

describe("alien pools and spatial grid", () => {
  it("refuses spawns deterministically when the pool is exhausted", () => {
    const pool = new AlienPool(2);
    expect(pool.spawn("drone", 10)).not.toBeNull();
    expect(pool.spawn("drone", 20)).not.toBeNull();
    expect(pool.spawn("drone", 30)).toBeNull();
    expect(pool.active).toBe(2);
    expect(pool.aliens).toHaveLength(2);
  });

  it("queries only nearby buckets", () => {
    const grid = new SpatialGrid(24, 8);
    const aliens = [new LiteCombatant({ id: 1, hp: 10, x: 10 }), new LiteCombatant({ id: 2, hp: 10, x: 100 })];
    for (const alien of aliens) alien.active = true;
    grid.rebuild(aliens);
    const found: number[] = [];
    grid.query(10, 20, (alien) => found.push(alien.id));
    expect(found).toEqual([1]);
  });

  it("separates stacked aliens by at least four pixels", () => {
    const aliens = [new LiteCombatant({ id: 1, hp: 10, x: 100 }), new LiteCombatant({ id: 2, hp: 10, x: 100.2 })];
    for (const alien of aliens) alien.active = true;
    const grid = new SpatialGrid();
    grid.rebuild(aliens);
    separateAliens(grid, aliens);
    expect(Math.abs(aliens[0]!.x - aliens[1]!.x)).toBeGreaterThanOrEqual(6.9);
  });
});

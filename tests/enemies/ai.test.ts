import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../src/core/rng";
import { updateAlienAi, type AlienAiEvents } from "../../src/enemies/ai";
import { enemyById } from "../../src/data/enemies";
import { AlienPool } from "../../src/enemies/pool";

describe("alien AI", () => {
  it("telegraphs every enemy attack for at least twelve frames", () => {
    for (const id of ["drone", "brute", "spitter", "leaper", "exploder", "elite"]) {
      expect(enemyById(id).attack.startup).toBeGreaterThanOrEqual(12);
    }
    const pool = new AlienPool(1);
    const alien = pool.spawn("drone", 0)!;
    const events: AlienAiEvents = {};
    updateAlienAi(alien, enemyById("drone"), 18, mulberry32(1), true, events);
    expect(alien.state).toBe("attack");
    expect(alien.move?.startup).toBeGreaterThanOrEqual(12);
  });

  it("fires a spitter projectile only when its telegraph becomes active", () => {
    const pool = new AlienPool(1);
    const alien = pool.spawn("spitter", 0)!;
    const rng = mulberry32(2);
    const events: AlienAiEvents = {};
    updateAlienAi(alien, enemyById("spitter"), 100, rng, true, events);
    expect(events.projectile).toBeUndefined();
    for (let frame = 0; frame < 20 && !events.projectile; frame += 1) updateAlienAi(alien, enemyById("spitter"), 100, rng, true, events);
    expect(events.projectile?.spec.damage).toBe(8);
  });

  it("triggers an exploder area attack during active frames", () => {
    const pool = new AlienPool(1);
    const alien = pool.spawn("exploder", 0)!;
    const rng = mulberry32(3);
    const events: AlienAiEvents = {};
    updateAlienAi(alien, enemyById("exploder"), 10, rng, true, events);
    expect(events.explosion).toBeUndefined();
    for (let frame = 0; frame < 20 && !events.explosion; frame += 1) updateAlienAi(alien, enemyById("exploder"), 10, rng, true, events);
    expect(events.explosion?.damage).toBe(18);
  });
});

import { describe, expect, it } from "vitest";
import { WEAPONS, weaponById } from "../../src/data/weapons";
import { ProjectilePool, WeaponState, createShots } from "../../src/roster/weapon";

describe("weapons", () => {
  it("respects fire rate and regenerates ammo without exceeding capacity", () => {
    const weapon = weaponById("gunner-pistols");
    const state = new WeaponState(weapon);
    expect(state.fire(1)).not.toBeNull();
    expect(state.ammo).toBe(weapon.ammoMax - 1);
    expect(state.fire(1)).toBeNull();
    for (let frame = 0; frame < weapon.fireRate; frame += 1) state.update();
    expect(state.fire(1)).not.toBeNull();
    for (let frame = 0; frame < 10000; frame += 1) state.update();
    expect(state.ammo).toBe(weapon.ammoMax);
  });

  it("creates distinct spread, burst, arc, beam, deploy, and piercing patterns", () => {
    expect(createShots(weaponById("brawler-shotgun"), 1)).toHaveLength(4);
    expect(createShots(weaponById("speedster-smg"), 1).map((shot) => shot.delay)).toEqual([0, 4, 8]);
    expect(createShots(weaponById("tank-grenade"), 1)[0]?.gravity).toBeGreaterThan(0);
    expect(createShots(weaponById("pyro-flame"), 1)[0]?.kind).toBe("beam");
    expect(createShots(weaponById("engineer-deploy"), 1)[0]?.kind).toBe("deploy");
    expect(createShots(weaponById("marksman-rifle"), 1)[0]?.pierce).toBe(true);
    expect(WEAPONS).toHaveLength(8);
  });

  it("uses a fixed projectile pool and returns null on exhaustion", () => {
    const pool = new ProjectilePool(2);
    const spec = createShots(weaponById("gunner-pistols"), 1)[0]!;
    expect(pool.spawn(spec, 0, 0, "player")).not.toBeNull();
    expect(pool.spawn(spec, 0, 0, "enemy")).not.toBeNull();
    expect(pool.spawn(spec, 0, 0, "player")).toBeNull();
    expect(pool.active).toBe(2);
  });
});

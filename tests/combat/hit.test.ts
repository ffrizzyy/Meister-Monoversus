import { describe, expect, it } from "vitest";
import { Combatant } from "../../src/combat/combatant";
import { combatantHitsCombatant } from "../../src/combat/hit-resolution";
import { testLoadout, testMove, EMPTY_INPUT } from "./fixtures";

function fighter(id: string, x: number) {
  return new Combatant(testLoadout(), { id, hp: 100, walkSpeed: 2, jumpVelocity: 8, weight: 100, x, y: 0 });
}

describe("hit resolution", () => {
  it("hits a target only once and freezes both sides for hit-stop", () => {
    const attacker = fighter("attacker", 0);
    const defender = fighter("defender", 25);
    attacker.startMove(testMove());
    let result = null;
    for (let frame = 1; frame <= 2 && !result; frame += 1) {
      attacker.step(EMPTY_INPUT, frame);
      result = combatantHitsCombatant(attacker, defender);
    }
    expect(result?.damage).toBe(10);
    expect(defender.hp).toBe(90);
    expect(attacker.hitstop).toBe(5);
    expect(defender.hitstop).toBe(5);
    const moveFrame = attacker.moveFrame;
    attacker.step(EMPTY_INPUT, 3);
    expect(attacker.moveFrame).toBe(moveFrame);
    for (let frame = 4; frame <= 12; frame += 1) {
      attacker.step(EMPTY_INPUT, frame);
      combatantHitsCombatant(attacker, defender);
    }
    expect(defender.hp).toBe(90);
  });

  it("sends a launcher into airborne hitstun and grants get-up invulnerability", () => {
    const attacker = fighter("attacker", 0);
    const defender = fighter("defender", 25);
    const launcher = testMove({ launcher: true, knockback: { x: 3, y: 7 }, startup: 0, active: 4, recovery: 4 });
    attacker.startMove(launcher);
    for (let frame = 1; frame <= 4; frame += 1) {
      attacker.step(EMPTY_INPUT, frame);
      if (combatantHitsCombatant(attacker, defender)) break;
    }
    expect(defender.state).toBe("airHitstun");
    for (let frame = 2; frame <= 60 && defender.state !== "getUp"; frame += 1) defender.step(EMPTY_INPUT, frame);
    expect(defender.state).toBe("getUp");
    expect(defender.invulnerableFrames).toBeGreaterThan(0);
  });
});

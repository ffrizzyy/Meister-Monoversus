import { describe, expect, it } from "vitest";
import { FIGHTERS, fighterById } from "../../src/data/fighters";
import { Combatant } from "../../src/combat/combatant";
import { isFighterUnlocked, unlockAfterStage } from "../../src/roster/unlock";
import { validateFighters } from "../../src/roster/schema-validator";
import { EMPTY_INPUT } from "../combat/fixtures";

describe("roster", () => {
  it("contains eight valid, distinct fighters", () => {
    expect(validateFighters()).toEqual([]);
    expect(FIGHTERS).toHaveLength(8);
    expect(new Set(FIGHTERS.map((fighter) => fighter.id)).size).toBe(8);
    expect(new Set(FIGHTERS.map((fighter) => fighter.weapon.pattern)).size).toBe(6);
  });

  it("can instantiate every fighter and run a scripted light chain", () => {
    for (const definition of FIGHTERS) {
      const fighter = new Combatant(definition.moves, {
        id: definition.id, hp: definition.stats.hp, walkSpeed: definition.stats.walkSpeed,
        jumpVelocity: definition.stats.jumpVelocity, weight: definition.stats.weight, playerIndex: 0,
      });
      fighter.startMove(definition.moves.light[0]!);
      for (let frame = 1; frame <= 30; frame += 1) fighter.step(EMPTY_INPUT, frame);
      expect(fighter.hp).toBe(definition.stats.hp);
    }
  });

  it("applies stage unlocks retroactively", () => {
    expect(isFighterUnlocked(fighterById("brawler"), { clearedStages: [], unlockedFighters: [] })).toBe(true);
    expect(isFighterUnlocked(fighterById("martial"), { clearedStages: [], unlockedFighters: [] })).toBe(false);
    expect(isFighterUnlocked(fighterById("martial"), { clearedStages: [3], unlockedFighters: [] })).toBe(true);
    expect(unlockAfterStage(6, { clearedStages: [3, 4, 5], unlockedFighters: [] }).map((fighter) => fighter.id)).toEqual(["marksman"]);
  });
});

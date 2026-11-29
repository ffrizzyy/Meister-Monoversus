import { describe, expect, it } from "vitest";
import { Combatant } from "../../src/combat/combatant";
import { BossArena } from "../../src/bosses/arena";
import { BossController } from "../../src/bosses/controller";
import { BOSSES, bossById } from "../../src/data/bosses";
import { validateBosses } from "../../src/bosses/validator";
import { mulberry32 } from "../../src/core/rng";

function bossCombatant(id: string) {
  const definition = bossById(id);
  return new Combatant(definition.moves, {
    id: definition.id, hp: definition.hp, walkSpeed: definition.walkSpeed,
    jumpVelocity: definition.jumpVelocity, weight: definition.weight, x: 100, y: 0,
  });
}

describe("bosses", () => {
  it("validates twelve bosses and all telegraphs", () => {
    expect(BOSSES).toHaveLength(12);
    expect(validateBosses()).toEqual([]);
    expect(bossById("monoversus-core").phases).toHaveLength(4);
  });

  it("transitions at exact HP thresholds and grants invulnerability", () => {
    const combatant = bossCombatant("neon-fang");
    const controller = new BossController(combatant, bossById("neon-fang"), mulberry32(1));
    combatant.hp = Math.floor(combatant.maxHp * 0.66);
    const result = controller.update(new Combatant(bossById("neon-fang").moves, { id: "player", hp: 100, walkSpeed: 2, jumpVelocity: 8, weight: 100, x: 130 }), 1);
    expect(controller.phaseIndex).toBe(1);
    expect(result.events[0]).toEqual({ type: "phase", phase: 1 });
    expect(combatant.invulnerableFrames).toBe(36);
  });

  it("produces reproducible attack choices for the same seed", () => {
    const run = () => {
      const combatant = bossCombatant("void-warden");
      const controller = new BossController(combatant, bossById("void-warden"), mulberry32(77));
      const target = new Combatant(bossById("void-warden").moves, { id: "player", hp: 100, walkSpeed: 2, jumpVelocity: 8, weight: 100, x: 190 });
      const attacks: string[] = [];
      for (let frame = 0; frame < 600; frame += 1) {
        const result = controller.update(target, frame);
        for (const event of result.events) if (event.type === "attack") attacks.push(event.moveId);
        combatant.step(result.input, frame);
        combatant.hitstop = 0;
      }
      return attacks;
    };
    expect(run()).toEqual(run());
  });

  it("locks and releases the arena in order", () => {
    const arena = new BossArena();
    arena.lock(50, 300);
    expect(arena.locked).toBe(true);
    expect(arena.clamp(500)).toBe(300);
    arena.release();
    expect(arena.drainEvents()).toEqual(["lock", "release"]);
  });
});

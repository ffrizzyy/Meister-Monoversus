import { describe, expect, it } from "vitest";
import { Combatant } from "../../src/combat/combatant";
import { EMPTY_INPUT } from "./fixtures";

function fighter() {
  return new Combatant({
    light: [{ id: "light", startup: 1, active: 1, recovery: 2, damage: 5, hitstun: 5, knockback: { x: 1, y: 0 }, hitstop: 2, meterGain: 3, hitboxes: [] }],
    heavy: { id: "heavy", startup: 2, active: 1, recovery: 2, damage: 8, hitstun: 6, knockback: { x: 1, y: 0 }, hitstop: 2, meterGain: 4, hitboxes: [] },
    air: [{ id: "air", startup: 1, active: 1, recovery: 2, damage: 5, hitstun: 5, knockback: { x: 1, y: 0 }, hitstop: 2, meterGain: 3, hitboxes: [] }],
    launcher: { id: "launcher", startup: 2, active: 1, recovery: 2, damage: 8, hitstun: 6, knockback: { x: 1, y: 6 }, hitstop: 2, meterGain: 4, hitboxes: [], launcher: true },
    specials: {
      neutral: { id: "neutral", startup: 2, active: 1, recovery: 2, damage: 8, hitstun: 6, knockback: { x: 1, y: 0 }, hitstop: 2, meterGain: 4, hitboxes: [] },
      forward: { id: "forward", startup: 2, active: 1, recovery: 2, damage: 8, hitstun: 6, knockback: { x: 1, y: 0 }, hitstop: 2, meterGain: 4, hitboxes: [] },
      down: { id: "down", startup: 2, active: 1, recovery: 2, damage: 8, hitstun: 6, knockback: { x: 1, y: 0 }, hitstop: 2, meterGain: 4, hitboxes: [] },
    },
    superMove: { id: "super", startup: 4, active: 2, recovery: 4, damage: 20, hitstun: 10, knockback: { x: 4, y: 0 }, hitstop: 5, meterGain: 0, hitboxes: [] },
  }, { id: "player", hp: 120, walkSpeed: 2, jumpVelocity: 8, weight: 100 });
}

describe("Combatant input", () => {
  it("buffers a special during recovery and triggers on the first actionable frame", () => {
    const combatant = fighter();
    combatant.startMove(combatant.loadout.light[0]!);
    for (let frame = 1; frame <= 6; frame += 1) combatant.step(EMPTY_INPUT, frame);
    combatant.queueInput({ held: new Set(), pressed: new Set(["special"]), released: new Set() }, 6);
    combatant.step(EMPTY_INPUT, 7);
    combatant.step(EMPTY_INPUT, 8);
    expect(combatant.currentMove?.id).toBe("neutral");
  });

  it("resolves forward/down modifiers and spends a full super meter", () => {
    const combatant = fighter();
    combatant.queueInput({ held: new Set(["right"]), pressed: new Set(["special"]), released: new Set() }, 1);
    combatant.step(EMPTY_INPUT, 1);
    expect(combatant.currentMove?.id).toBe("forward");
    combatant.state = "idle";
    combatant.currentMove = null;
    combatant.meter = 100;
    combatant.queueInput({ held: new Set(), pressed: new Set(["super"]), released: new Set() }, 2);
    combatant.step(EMPTY_INPUT, 2);
    expect(combatant.currentMove).toMatchObject({ id: "super" });
    expect(combatant.meter).toBe(0);
  });

  it("jumps and returns to idle on landing", () => {
    const combatant = fighter();
    combatant.queueInput({ held: new Set(), pressed: new Set(["jump"]), released: new Set() }, 1);
    combatant.step(EMPTY_INPUT, 1);
    expect(combatant.state).toBe("jumpUp");
    for (let frame = 2; frame <= 60 && combatant.state !== "idle"; frame += 1) combatant.step(EMPTY_INPUT, frame);
    expect(combatant.y).toBe(0);
    expect(combatant.state).toBe("idle");
  });
});

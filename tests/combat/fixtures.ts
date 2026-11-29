import type { Action, InputSnapshot } from "../../src/core/input";
import type { CombatLoadout } from "../../src/combat/combatant";
import type { Move } from "../../src/combat/moves";

export function testMove(overrides: Partial<Move> = {}): Move {
  return {
    id: "punch",
    startup: 2,
    active: 2,
    recovery: 4,
    damage: 10,
    hitstun: 12,
    knockback: { x: 2, y: 0 },
    hitstop: 5,
    meterGain: 4,
    hitboxes: [{ from: 2, to: 4, x: 10, y: -30, w: 30, h: 20 }],
    ...overrides,
  };
}

export function testLoadout(overrides: Partial<CombatLoadout> = {}): CombatLoadout {
  const first = testMove({ id: "light-1", cancelOnHit: ["light-2", "heavy"] });
  const second = testMove({ id: "light-2", damage: 9 });
  const heavy = testMove({ id: "heavy", startup: 6, recovery: 8, damage: 16 });
  const special = testMove({ id: "special", startup: 4, recovery: 8, damage: 18, kind: "special" });
  const superMove = testMove({ id: "super", startup: 8, recovery: 16, damage: 35, kind: "super" });
  return {
    light: [first, second],
    heavy,
    air: [testMove({ id: "air-light", knockback: { x: 1, y: 0 } })],
    launcher: testMove({ id: "launcher", startup: 8, recovery: 12, damage: 14, launcher: true, knockback: { x: 3, y: 7 } }),
    specials: { neutral: special, forward: special, down: special },
    superMove,
    ...overrides,
  };
}

export const EMPTY_INPUT: InputSnapshot = {
  held: new Set<Action>(),
  pressed: new Set<Action>(),
  released: new Set<Action>(),
};

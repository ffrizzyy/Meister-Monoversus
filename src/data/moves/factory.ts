import type { CombatLoadout } from "../../combat/combatant";
import type { Move } from "../../combat/moves";
import type { MoveProfile } from "../../roster/schema";

function move(prefix: string, suffix: string, values: Omit<Move, "id">): Move {
  return { id: `${prefix}-${suffix}`, ...values };
}

export function createFighterMoves(prefix: string, profile: MoveProfile): CombatLoadout {
  const box = (from: number, to: number, reach = profile.reach, y = -34, h = 22) => ({ from, to, x: 8, y, w: reach, h });
  const light1 = move(prefix, "light-1", {
    startup: profile.lightStartup,
    active: 3,
    recovery: 8,
    damage: profile.lightDamage,
    hitstun: 12,
    knockback: { x: 1.5, y: 0 },
    hitstop: 4,
    meterGain: 4,
    hitboxes: [box(profile.lightStartup, profile.lightStartup + 3)],
    cancelOnHit: [`${prefix}-light-2`, `${prefix}-heavy`],
  });
  const light2 = move(prefix, "light-2", {
    startup: profile.lightStartup + 1,
    active: 3,
    recovery: 9,
    damage: profile.lightDamage + 1,
    hitstun: 13,
    knockback: { x: 1.8, y: 0 },
    hitstop: 5,
    meterGain: 4,
    hitboxes: [box(profile.lightStartup + 1, profile.lightStartup + 4, profile.reach + 4)],
    cancelOnHit: [`${prefix}-light-3`, `${prefix}-heavy`],
  });
  const light3 = move(prefix, "light-3", {
    startup: profile.lightStartup + 3,
    active: 4,
    recovery: 13,
    damage: profile.lightDamage + 3,
    hitstun: 16,
    knockback: { x: profile.knockback, y: 0 },
    hitstop: 6,
    meterGain: 5,
    hitboxes: [box(profile.lightStartup + 3, profile.lightStartup + 7, profile.reach + 8)],
  });
  const heavy = move(prefix, "heavy", {
    startup: profile.heavyStartup,
    active: 4,
    recovery: 15,
    damage: profile.heavyDamage,
    hitstun: 20,
    knockback: { x: profile.knockback * 2.2, y: 0 },
    hitstop: 7,
    meterGain: 7,
    hitboxes: [box(profile.heavyStartup, profile.heavyStartup + 4, profile.reach + 10, -30, 30)],
  });
  const launcher = move(prefix, "launcher", {
    startup: profile.heavyStartup + 3,
    active: 4,
    recovery: 18,
    damage: Math.round(profile.heavyDamage * 0.8),
    hitstun: 22,
    knockback: { x: 2, y: 7.5 },
    hitstop: 7,
    meterGain: 7,
    hitboxes: [box(profile.heavyStartup + 3, profile.heavyStartup + 7, profile.reach + 6, -26, 34)],
    launcher: true,
  });
  const airLight = move(prefix, "air-light", {
    startup: 5,
    active: 4,
    recovery: 9,
    damage: profile.lightDamage,
    hitstun: 12,
    knockback: { x: 1.5, y: 0 },
    hitstop: 4,
    meterGain: 4,
    hitboxes: [box(5, 9, profile.reach + 4, -28, 26)],
    cancelOnHit: [`${prefix}-air-heavy`],
  });
  const airHeavy = move(prefix, "air-heavy", {
    startup: 8,
    active: 5,
    recovery: 12,
    damage: profile.heavyDamage,
    hitstun: 18,
    knockback: { x: profile.knockback, y: 3 },
    hitstop: 6,
    meterGain: 6,
    hitboxes: [box(8, 13, profile.reach + 8, -22, 34)],
    launcher: true,
  });
  const special = (suffix: string, startup: number, damage: number, reach: number, options: Partial<Move> = {}): Move =>
    move(prefix, suffix, {
      startup,
      active: 5,
      recovery: 17,
      damage,
      hitstun: 22,
      knockback: { x: profile.knockback * 3, y: 0 },
      hitstop: 7,
      meterGain: 5,
      hitboxes: [box(startup, startup + 5, reach, -32, 30)],
      kind: "special",
      cooldown: 36,
      ...options,
    });
  const neutral = special("special-neutral", profile.specialStartup, profile.specialDamage, profile.reach + 12);
  const forward = special("special-forward", profile.specialStartup + 3, profile.specialDamage + 3, profile.reach + 24, {
    moveX: 2.5,
    knockback: { x: profile.knockback * 4, y: 0 },
  });
  const down = special("special-down", profile.specialStartup + 5, profile.specialDamage + 5, profile.reach + 4, {
    launcher: true,
    knockback: { x: 2, y: 8 },
    hitboxes: [box(profile.specialStartup + 5, profile.specialStartup + 10, profile.reach + 8, -18, 24)],
  });
  const superMove = move(prefix, "super", {
    startup: 10,
    active: 10,
    recovery: 26,
    damage: profile.superDamage,
    hitstun: 30,
    knockback: { x: 8, y: 5 },
    hitstop: 9,
    meterGain: 0,
    hitboxes: [box(10, 20, profile.reach + 34, -34, 54)],
    kind: "super",
    invulnerable: true,
    launcher: true,
  });

  return {
    light: [light1, light2, light3],
    heavy,
    air: [airLight, airHeavy],
    launcher,
    specials: { neutral, forward, down },
    superMove,
  };
}

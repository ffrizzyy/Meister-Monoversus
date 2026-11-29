import type { FighterDef, MoveProfile } from "../../roster/schema";
import { createFighterMoves } from "../moves/factory";
import { weaponById } from "../weapons";

const profile: MoveProfile = {
  lightDamage: 5,
  lightStartup: 5,
  heavyDamage: 10,
  heavyStartup: 11,
  specialDamage: 8,
  specialStartup: 10,
  superDamage: 26,
  knockback: 2,
  reach: 38,
};

export const gunner: FighterDef = {
  id: "gunner",
  name: "Vera Voss",
  archetype: "gunner",
  description: "A highly mobile skirmisher whose twin pistols cover the gaps left by her light melee.",
  stats: { hp: 100, walkSpeed: 2.35, jumpVelocity: 9.1, weight: 82 },
  moves: createFighterMoves("gunner", profile),
  weapon: weaponById("gunner-pistols"),
  palette: {
    primary: 0x3d8bff,
    secondary: 0x182848,
    skin: 0xf0c8a0,
    accent: 0x63d7ff,
  },
  spriteKey: "gunner",
  unlock: "start",
  playerIndex: 0,
};

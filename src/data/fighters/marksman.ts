import type { FighterDef, MoveProfile } from "../../roster/schema";
import { createFighterMoves } from "../moves/factory";
import { weaponById } from "../weapons";

const profile: MoveProfile = {
  lightDamage: 4,
  lightStartup: 7,
  heavyDamage: 9,
  heavyStartup: 14,
  specialDamage: 8,
  specialStartup: 12,
  superDamage: 25,
  knockback: 1.9,
  reach: 36,
};

export const marksman: FighterDef = {
  id: "marksman",
  name: "Silas Cross",
  archetype: "marksman",
  description: "A fragile long-range specialist whose minimal melee exists mainly to create space.",
  stats: { hp: 90, walkSpeed: 1.85, jumpVelocity: 8, weight: 78 },
  moves: createFighterMoves("marksman", profile),
  weapon: weaponById("marksman-rifle"),
  palette: {
    primary: 0x8c9caf,
    secondary: 0x252c38,
    skin: 0xc88f68,
    accent: 0xf3f7ff,
  },
  spriteKey: "marksman",
  unlock: { stage: 6 },
  playerIndex: 0,
};

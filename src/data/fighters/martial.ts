import type { FighterDef, MoveProfile } from "../../roster/schema";
import { createFighterMoves } from "../moves/factory";
import { weaponById } from "../weapons";

const profile: MoveProfile = {
  lightDamage: 8,
  lightStartup: 4,
  heavyDamage: 17,
  heavyStartup: 10,
  specialDamage: 18,
  specialStartup: 9,
  superDamage: 36,
  knockback: 2.6,
  reach: 82,
};

export const martial: FighterDef = {
  id: "martial",
  name: "Mei Sato",
  archetype: "martial",
  description: "A disciplined martial artist with the longest reach and the smoothest three-hit combo.",
  stats: { hp: 105, walkSpeed: 2.05, jumpVelocity: 8.8, weight: 88 },
  moves: createFighterMoves("martial", profile),
  weapon: weaponById("martial-bolt"),
  palette: {
    primary: 0x9b6bdd,
    secondary: 0x35254f,
    skin: 0xe5b58c,
    accent: 0xd9a7ff,
  },
  spriteKey: "martial",
  unlock: { stage: 3 },
  playerIndex: 0,
};

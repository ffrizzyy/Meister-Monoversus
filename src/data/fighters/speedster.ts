import type { FighterDef, MoveProfile } from "../../roster/schema";
import { createFighterMoves } from "../moves/factory";
import { weaponById } from "../weapons";

const profile: MoveProfile = {
  lightDamage: 4,
  lightStartup: 3,
  heavyDamage: 8,
  heavyStartup: 7,
  specialDamage: 7,
  specialStartup: 7,
  superDamage: 24,
  knockback: 1.8,
  reach: 34,
};

export const speedster: FighterDef = {
  id: "speedster",
  name: "Kai Kestrel",
  archetype: "speedster",
  description: "A fragile speed demon who overwhelms foes with rapid movement and low-damage strikes.",
  stats: { hp: 85, walkSpeed: 2.7, jumpVelocity: 9.8, weight: 75 },
  moves: createFighterMoves("speedster", profile),
  weapon: weaponById("speedster-smg"),
  palette: {
    primary: 0x8ddc4e,
    secondary: 0x234c36,
    skin: 0xb97852,
    accent: 0x9cf28b,
  },
  spriteKey: "speedster",
  unlock: "start",
  playerIndex: 0,
};

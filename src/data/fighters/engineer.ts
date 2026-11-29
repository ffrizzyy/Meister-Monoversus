import type { FighterDef, MoveProfile } from "../../roster/schema";
import { createFighterMoves } from "../moves/factory";
import { weaponById } from "../weapons";

const profile: MoveProfile = {
  lightDamage: 8,
  lightStartup: 7,
  heavyDamage: 15,
  heavyStartup: 13,
  specialDamage: 14,
  specialStartup: 14,
  superDamage: 32,
  knockback: 2.7,
  reach: 50,
};

export const engineer: FighterDef = {
  id: "engineer",
  name: "Dr. Iona Volt",
  archetype: "engineer",
  description: "A resourceful inventor who balances medium-range strikes with deployable firepower.",
  stats: { hp: 120, walkSpeed: 1.65, jumpVelocity: 8.1, weight: 118 },
  moves: createFighterMoves("engineer", profile),
  weapon: weaponById("engineer-deploy"),
  palette: {
    primary: 0x36b79a,
    secondary: 0x1c4b4c,
    skin: 0xcfa27f,
    accent: 0x5ce1c2,
  },
  spriteKey: "engineer",
  unlock: { stage: 9 },
  playerIndex: 0,
};

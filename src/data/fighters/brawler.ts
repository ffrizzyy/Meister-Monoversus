import type { FighterDef, MoveProfile } from "../../roster/schema";
import { createFighterMoves } from "../moves/factory";
import { weaponById } from "../weapons";

const profile: MoveProfile = {
  lightDamage: 10,
  lightStartup: 6,
  heavyDamage: 19,
  heavyStartup: 13,
  specialDamage: 17,
  specialStartup: 12,
  superDamage: 38,
  knockback: 3.2,
  reach: 58,
};

export const brawler: FighterDef = {
  id: "brawler",
  name: "Rex Rourke",
  archetype: "brawler",
  description: "A balanced close-range bruiser who trades reach for punishing strikes and sturdy fundamentals.",
  stats: { hp: 125, walkSpeed: 1.75, jumpVelocity: 8.3, weight: 112 },
  moves: createFighterMoves("brawler", profile),
  weapon: weaponById("brawler-shotgun"),
  palette: {
    primary: 0xd94f4f,
    secondary: 0x3d2732,
    skin: 0xd9a06c,
    accent: 0xf6c85f,
  },
  spriteKey: "brawler",
  unlock: "start",
  playerIndex: 0,
};

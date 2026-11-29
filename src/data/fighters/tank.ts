import type { FighterDef, MoveProfile } from "../../roster/schema";
import { createFighterMoves } from "../moves/factory";
import { weaponById } from "../weapons";

const profile: MoveProfile = {
  lightDamage: 13,
  lightStartup: 10,
  heavyDamage: 28,
  heavyStartup: 18,
  specialDamage: 24,
  specialStartup: 17,
  superDamage: 48,
  knockback: 4.5,
  reach: 72,
};

export const tank: FighterDef = {
  id: "tank",
  name: "Bruno Brick",
  archetype: "tank",
  description: "A slow-moving fortress with massive health and devastating close-range heavies.",
  stats: { hp: 170, walkSpeed: 1.3, jumpVelocity: 7, weight: 150 },
  moves: createFighterMoves("tank", profile),
  weapon: weaponById("tank-grenade"),
  palette: {
    primary: 0xd97a32,
    secondary: 0x4b3c32,
    skin: 0xe0aa7a,
    accent: 0xffa45c,
  },
  spriteKey: "tank",
  unlock: "start",
  playerIndex: 0,
};

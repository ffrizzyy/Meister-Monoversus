import type { FighterDef, MoveProfile } from "../../roster/schema";
import { createFighterMoves } from "../moves/factory";
import { weaponById } from "../weapons";

const profile: MoveProfile = {
  lightDamage: 9,
  lightStartup: 6,
  heavyDamage: 17,
  heavyStartup: 12,
  specialDamage: 16,
  specialStartup: 11,
  superDamage: 34,
  knockback: 3,
  reach: 48,
};

export const pyro: FighterDef = {
  id: "pyro",
  name: "Ember Vale",
  archetype: "pyro",
  description: "An aggressive firestarter built for sustained close-to-mid pressure and scorching heavies.",
  stats: { hp: 115, walkSpeed: 1.8, jumpVelocity: 8.5, weight: 100 },
  moves: createFighterMoves("pyro", profile),
  weapon: weaponById("pyro-flame"),
  palette: {
    primary: 0xe4543f,
    secondary: 0x552a28,
    skin: 0xd39a71,
    accent: 0xff704d,
  },
  spriteKey: "pyro",
  unlock: { stage: 12 },
  playerIndex: 0,
};

import type { PlayerIndex } from "../core/input";
import type { CombatLoadout } from "../combat/combatant";

export type FighterArchetype = "brawler" | "gunner" | "speedster" | "tank" | "martial" | "marksman" | "engineer" | "pyro";

export interface FighterStats {
  hp: number;
  walkSpeed: number;
  jumpVelocity: number;
  weight: number;
}

export type WeaponPattern = "single" | "burst" | "spread" | "arc" | "beam" | "deploy";

export interface WeaponDef {
  id: string;
  name: string;
  fireRate: number;
  damage: number;
  speed: number;
  range: number;
  ammoMax: number;
  ammoRegen: number;
  pattern: WeaponPattern;
  pierce?: boolean;
  pellets?: number;
  color?: number;
}

export interface FighterPalette {
  primary: number;
  secondary: number;
  skin: number;
  accent: number;
}

export interface FighterDef {
  id: string;
  name: string;
  archetype: FighterArchetype;
  description: string;
  stats: FighterStats;
  moves: CombatLoadout;
  weapon: WeaponDef;
  palette: FighterPalette;
  spriteKey: string;
  unlock: { stage: number } | "start";
  playerIndex: PlayerIndex;
}

export interface MoveProfile {
  lightDamage: number;
  lightStartup: number;
  heavyDamage: number;
  heavyStartup: number;
  specialDamage: number;
  specialStartup: number;
  superDamage: number;
  knockback: number;
  reach: number;
}

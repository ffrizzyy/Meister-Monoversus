import type { WeaponBoost } from "../roster/weapon";

export const WEAPON_PICKUPS: readonly WeaponBoost[] = [
  { id: "overcharge", name: "Overcharge", damageMultiplier: 1.75, fireRateMultiplier: 0.8, expiresFrames: 600 },
  { id: "piercing", name: "Piercing Rounds", damageMultiplier: 1.25, fireRateMultiplier: 1, expiresFrames: 480, pierce: true },
  { id: "rapid", name: "Rapid Feed", damageMultiplier: 1, fireRateMultiplier: 0.55, expiresFrames: 420 },
];

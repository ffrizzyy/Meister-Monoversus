export type UpgradeId = "maxHp" | "meleeDamage" | "specialPower" | "meterGain" | "weaponDamage" | "ammoRegen";

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  baseCost: number;
}

export const MAX_UPGRADE_TIER = 5;

export const UPGRADES: readonly UpgradeDef[] = [
  { id: "maxHp", name: "Max HP", description: "+15 maximum health per tier", baseCost: 120 },
  { id: "meleeDamage", name: "Melee Damage", description: "+8% melee damage per tier", baseCost: 140 },
  { id: "specialPower", name: "Special Power", description: "+10% special and super damage per tier", baseCost: 160 },
  { id: "meterGain", name: "Meter Gain", description: "+12% super meter gain per tier", baseCost: 110 },
  { id: "weaponDamage", name: "Weapon Damage", description: "+10% weapon damage per tier", baseCost: 150 },
  { id: "ammoRegen", name: "Ammo Regen", description: "+18% ammo regeneration per tier", baseCost: 90 },
];

export function emptyUpgradeRanks(): Record<UpgradeId, number> {
  return { maxHp: 0, meleeDamage: 0, specialPower: 0, meterGain: 0, weaponDamage: 0, ammoRegen: 0 };
}

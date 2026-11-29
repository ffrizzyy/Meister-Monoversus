import { MAX_UPGRADE_TIER, UPGRADES, type UpgradeId } from "../data/upgrades";
import type { SaveData } from "./save";

export function upgradeCost(baseCost: number, currentTier: number): number {
  return Math.round(baseCost * Math.pow(1.5, currentTier));
}

export function purchaseUpgrade(save: SaveData, fighterId: string, upgradeId: UpgradeId): { ok: boolean; cost: number; reason?: string } {
  const ranks = save.upgrades[fighterId];
  const upgrade = UPGRADES.find((candidate) => candidate.id === upgradeId);
  if (!ranks || !upgrade) return { ok: false, cost: 0, reason: "Unknown upgrade" };
  const tier = ranks[upgradeId];
  if (tier >= MAX_UPGRADE_TIER) return { ok: false, cost: 0, reason: "Already maxed" };
  const cost = upgradeCost(upgrade.baseCost, tier);
  if (save.cash < cost) return { ok: false, cost, reason: "Not enough cash" };
  save.cash -= cost;
  ranks[upgradeId] = tier + 1;
  return { ok: true, cost };
}

export function purchaseHealingItem(save: SaveData, cost = 80): boolean {
  if (save.cash < cost || save.healingItems >= 99) return false;
  save.cash -= cost;
  save.healingItems += 1;
  return true;
}

export interface FighterModifiers {
  maxHpBonus: number;
  meleeDamage: number;
  specialDamage: number;
  meterGain: number;
  weaponDamage: number;
  ammoRegen: number;
}

export function fighterModifiers(save: SaveData, fighterId: string): FighterModifiers {
  const ranks: Partial<Record<UpgradeId, number>> = save.upgrades[fighterId] ?? {};
  const tier = (id: UpgradeId): number => ranks[id] ?? 0;
  return {
    maxHpBonus: tier("maxHp") * 15,
    meleeDamage: 1 + tier("meleeDamage") * 0.08,
    specialDamage: 1 + tier("specialPower") * 0.1,
    meterGain: 1 + tier("meterGain") * 0.12,
    weaponDamage: 1 + tier("weaponDamage") * 0.1,
    ammoRegen: 1 + tier("ammoRegen") * 0.18,
  };
}

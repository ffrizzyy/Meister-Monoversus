import { describe, expect, it } from "vitest";
import { MAX_UPGRADE_TIER, UPGRADES } from "../../src/data/upgrades";
import { freshSave } from "../../src/progression/save";
import { fighterModifiers, purchaseHealingItem, purchaseUpgrade, upgradeCost } from "../../src/progression/shop";

describe("upgrade shop", () => {
  it("uses the rounded 1.5x cost curve for all five tiers", () => {
    expect([0, 1, 2, 3, 4].map((tier) => upgradeCost(100, tier))).toEqual([100, 150, 225, 338, 506]);
    for (const upgrade of UPGRADES) {
      for (let tier = 1; tier < MAX_UPGRADE_TIER; tier += 1) {
        expect(upgradeCost(upgrade.baseCost, tier)).toBeGreaterThan(upgradeCost(upgrade.baseCost, tier - 1));
      }
    }
  });

  it("rejects unaffordable and max-tier purchases", () => {
    const save = freshSave();
    save.cash = 100;
    expect(purchaseUpgrade(save, "brawler", "maxHp").ok).toBe(false);
    save.cash = 10000;
    for (let tier = 0; tier < MAX_UPGRADE_TIER; tier += 1) expect(purchaseUpgrade(save, "brawler", "maxHp").ok).toBe(true);
    expect(purchaseUpgrade(save, "brawler", "maxHp").ok).toBe(false);
    expect(save.upgrades.brawler!.maxHp).toBe(5);
  });

  it("applies per-fighter modifiers and sells healing items", () => {
    const save = freshSave();
    save.cash = 500;
    purchaseUpgrade(save, "gunner", "weaponDamage");
    const modifiers = fighterModifiers(save, "gunner");
    expect(modifiers.weaponDamage).toBeCloseTo(1.1);
    expect(fighterModifiers(save, "brawler").weaponDamage).toBe(1);
    expect(purchaseHealingItem(save)).toBe(true);
    expect(save.healingItems).toBe(1);
  });
});

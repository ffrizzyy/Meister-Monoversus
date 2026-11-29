import { describe, expect, it } from "vitest";
import { SAVE_KEY } from "../../src/core/constants";
import { freshSave, migrateSave, SaveStore, type StorageLike } from "../../src/progression/save";

class MemoryStorage implements StorageLike {
  readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}

describe("save/load", () => {
  it("round-trips progress, settings, upgrades, and checkpoints", () => {
    const storage = new MemoryStorage();
    const store = new SaveStore(storage);
    store.save.cash = 432;
    store.save.clearedStages = [1, 2, 3];
    store.save.upgrades.brawler!.meleeDamage = 3;
    store.save.settings.masterVolume = 0.25;
    store.save.checkpoint = { stageId: 2, waveIndex: 1, fighterId: "brawler", hp: 73, meter: 44, ammo: 5, cash: 400, x: 120, frame: 900 };
    expect(store.persist()).toBe(true);
    const loaded = new SaveStore(storage).save;
    expect(loaded.cash).toBe(432);
    expect(loaded.upgrades.brawler!.meleeDamage).toBe(3);
    expect(loaded.settings.masterVolume).toBe(0.25);
    expect(loaded.checkpoint?.hp).toBe(73);
    expect(storage.values.has(SAVE_KEY)).toBe(true);
  });

  it("falls back safely for corrupted JSON and unknown versions", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, "{broken");
    expect(new SaveStore(storage).save).toEqual(freshSave());
    storage.setItem(SAVE_KEY, JSON.stringify({ version: 99, cash: 9999 }));
    expect(new SaveStore(storage).save).toEqual(freshSave());
  });

  it("migrates legacy data and clamps settings and tiers", () => {
    const migrated = migrateSave({
      version: 0,
      cash: 100,
      settings: { masterVolume: 5, sfxVolume: -2, screenShake: false },
      upgrades: { brawler: { meleeDamage: 99 } },
    });
    expect(migrated.cash).toBe(100);
    expect(migrated.settings.masterVolume).toBe(1);
    expect(migrated.settings.sfxVolume).toBe(0);
    expect(migrated.upgrades.brawler!.meleeDamage).toBe(5);
  });

  it("uses an in-memory save when storage is unavailable", () => {
    const storage = new MemoryStorage();
    storage.setItem = () => { throw new Error("blocked"); };
    const store = new SaveStore(storage);
    store.save.cash = 50;
    expect(store.persist()).toBe(false);
    expect(store.save.cash).toBe(50);
  });
});

import { describe, expect, it } from "vitest";
import { Wallet } from "../../src/progression/wallet";
import { captureCheckpoint, restoreCheckpoint } from "../../src/progression/checkpoint";
import { freshSave } from "../../src/progression/save";

describe("wallet and checkpoints", () => {
  it("discards cash earned after the checkpoint on rollback", () => {
    const wallet = new Wallet(100);
    wallet.add(30);
    wallet.checkpoint();
    wallet.add(70);
    expect(wallet.amount).toBe(200);
    wallet.rollback();
    expect(wallet.amount).toBe(130);
    expect(wallet.spend(200)).toBe(false);
    expect(wallet.spend(30)).toBe(true);
  });

  it("captures and restores an exact checkpoint snapshot", () => {
    const save = freshSave();
    const checkpoint = captureCheckpoint(save, { stageId: 4, waveIndex: 2, fighterId: "gunner", hp: 81, meter: 63, ammo: 17, x: 333, frame: 1234 }, 456);
    save.cash = 999;
    save.checkpoint!.hp = 1;
    expect(restoreCheckpoint(save)).toEqual(checkpoint);
    expect(save.cash).toBe(456);
  });
});

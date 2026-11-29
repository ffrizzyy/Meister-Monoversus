import { describe, expect, it } from "vitest";
import { STAGES } from "../../src/data/stages";
import { completeStage, isStageUnlocked, nextStage } from "../../src/campaign/progression";
import { validateCampaign } from "../../src/campaign/validator";
import { freshSave } from "../../src/progression/save";

describe("campaign", () => {
  it("contains 12 valid stages across four environments", () => {
    expect(STAGES).toHaveLength(12);
    expect(validateCampaign()).toEqual([]);
    expect(new Set(STAGES.map((stage) => stage.environment)).size).toBe(4);
  });

  it("unlocks stages linearly and fighters retroactively", () => {
    const save = freshSave();
    expect(isStageUnlocked(save, 1)).toBe(true);
    expect(isStageUnlocked(save, 2)).toBe(false);
    completeStage(save, 1, 145);
    completeStage(save, 2, 170);
    completeStage(save, 3, 195);
    expect(isStageUnlocked(save, 4)).toBe(true);
    expect(save.unlockedFighters).toContain("martial");
    expect(nextStage(save)).toBe(4);
  });
});

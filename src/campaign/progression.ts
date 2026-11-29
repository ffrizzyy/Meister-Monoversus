import { FIGHTERS } from "../data/fighters";
import { STAGES } from "../data/stages";
import type { SaveData } from "../progression/save";

export function isStageUnlocked(save: SaveData, stageId: number): boolean {
  return stageId === 1 || save.clearedStages.includes(stageId - 1);
}

export function completeStage(save: SaveData, stageId: number, bonus: number): void {
  save.cash += bonus;
  if (!save.clearedStages.includes(stageId)) save.clearedStages.push(stageId);
  save.clearedStages.sort((a, b) => a - b);
  for (const fighter of FIGHTERS) {
    if (fighter.unlock !== "start" && save.clearedStages.includes(fighter.unlock.stage) && !save.unlockedFighters.includes(fighter.id)) {
      save.unlockedFighters.push(fighter.id);
    }
  }
}

export function nextStage(save: SaveData): number | null {
  return STAGES.find((stage) => isStageUnlocked(save, stage.id) && !save.clearedStages.includes(stage.id))?.id ?? null;
}

export function campaignComplete(save: SaveData): boolean {
  return save.clearedStages.includes(12);
}

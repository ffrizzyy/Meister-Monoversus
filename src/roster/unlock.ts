import { FIGHTERS } from "../data/fighters";
import type { FighterDef } from "./schema";

export interface UnlockProgress {
  clearedStages: readonly number[];
  unlockedFighters: readonly string[];
}

export function isFighterUnlocked(fighter: FighterDef, progress: UnlockProgress): boolean {
  if (fighter.unlock === "start") return true;
  return progress.clearedStages.includes(fighter.unlock.stage) || progress.unlockedFighters.includes(fighter.id);
}

export function unlockedFighters(progress: UnlockProgress): FighterDef[] {
  return FIGHTERS.filter((fighter) => isFighterUnlocked(fighter, progress));
}

export function unlockAfterStage(stage: number, progress: UnlockProgress): FighterDef[] {
  return FIGHTERS.filter((fighter) => fighter.unlock !== "start" && fighter.unlock.stage === stage && !isFighterUnlocked(fighter, progress));
}

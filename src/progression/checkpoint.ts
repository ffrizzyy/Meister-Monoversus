import type { CheckpointSnapshot, SaveData } from "./save";

export function captureCheckpoint(save: SaveData, snapshot: Omit<CheckpointSnapshot, "cash">, cash: number): CheckpointSnapshot {
  const checkpoint = { ...snapshot, cash };
  save.checkpoint = checkpoint;
  save.cash = cash;
  return checkpoint;
}

export function restoreCheckpoint(save: SaveData): CheckpointSnapshot | null {
  const checkpoint = save.checkpoint;
  if (!checkpoint) return null;
  save.cash = checkpoint.cash;
  return { ...checkpoint };
}

export function clearCheckpoint(save: SaveData): void {
  save.checkpoint = null;
}

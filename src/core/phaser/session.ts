import type Phaser from "phaser";
import { AudioManager } from "../../audio/manager";
import { SceneFlow } from "../sceneFlow";
import { SaveStore } from "../../progression/save";

export interface StageResult {
  stageId: number;
  stageName: string;
  cashEarned: number;
  bonus: number;
  kills: number;
  timeFrames: number;
  newUnlocks: string[];
}

export interface GameSession {
  store: SaveStore;
  flow: SceneFlow;
  audio: AudioManager;
  selectedStage: number;
  lastResult: StageResult | null;
}

export function createSession(): GameSession {
  const store = new SaveStore();
  const audio = new AudioManager();
  audio.applySettings(store.save.settings);
  return {
    store,
    flow: new SceneFlow(),
    audio,
    selectedStage: 1,
    lastResult: null,
  };
}

export function sessionFromRegistry(scene: Phaser.Scene): GameSession {
  return scene.registry.get("session") as GameSession;
}

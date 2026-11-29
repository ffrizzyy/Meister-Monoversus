import { SAVE_KEY } from "../core/constants";
import { emptyUpgradeRanks, MAX_UPGRADE_TIER, UPGRADES, type UpgradeId } from "../data/upgrades";
import { FIGHTERS } from "../data/fighters";
import { WAVE_TABLES } from "../data/waves";

export const SAVE_VERSION = 1;

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  screenShake: boolean;
  damageNumbers: boolean;
}

export interface CheckpointSnapshot {
  stageId: number;
  waveIndex: number;
  fighterId: string;
  hp: number;
  meter: number;
  ammo: number;
  cash: number;
  x: number;
  frame: number;
}

export interface SaveData {
  version: number;
  cash: number;
  upgrades: Record<string, Record<UpgradeId, number>>;
  unlockedFighters: string[];
  clearedStages: number[];
  selectedFighter: string;
  settings: GameSettings;
  checkpoint: CheckpointSnapshot | null;
  healingItems: number;
}

export function freshSave(): SaveData {
  const upgrades: SaveData["upgrades"] = {};
  for (const fighter of FIGHTERS) upgrades[fighter.id] = emptyUpgradeRanks();
  return {
    version: SAVE_VERSION,
    cash: 0,
    upgrades,
    unlockedFighters: FIGHTERS.filter((fighter) => fighter.unlock === "start").map((fighter) => fighter.id),
    clearedStages: [],
    selectedFighter: "brawler",
    settings: { masterVolume: 0.8, musicVolume: 0.65, sfxVolume: 0.85, screenShake: true, damageNumbers: true },
    checkpoint: null,
    healingItems: 0,
  };
}

function finiteNumber(value: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function normalizeSettings(value: unknown): GameSettings {
  const defaults = freshSave().settings;
  if (!value || typeof value !== "object") return defaults;
  const settings = value as Partial<GameSettings>;
  return {
    masterVolume: finiteNumber(settings.masterVolume, defaults.masterVolume, 0, 1),
    musicVolume: finiteNumber(settings.musicVolume, defaults.musicVolume, 0, 1),
    sfxVolume: finiteNumber(settings.sfxVolume, defaults.sfxVolume, 0, 1),
    screenShake: typeof settings.screenShake === "boolean" ? settings.screenShake : defaults.screenShake,
    damageNumbers: typeof settings.damageNumbers === "boolean" ? settings.damageNumbers : defaults.damageNumbers,
  };
}

function normalizeCheckpoint(value: unknown, unlockedFighters: ReadonlySet<string>): CheckpointSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const checkpoint = value as Partial<CheckpointSnapshot>;
  if (typeof checkpoint.stageId !== "number" || typeof checkpoint.fighterId !== "string") return null;
  const stageId = Math.round(finiteNumber(checkpoint.stageId, 1, 1, 12));
  if (!FIGHTERS.some((fighter) => fighter.id === checkpoint.fighterId) || !unlockedFighters.has(checkpoint.fighterId)) return null;
  const maxWaveIndex = Math.max(0, (WAVE_TABLES[stageId - 1]?.waves.length ?? 1) - 1);
  return {
    stageId,
    waveIndex: Math.round(finiteNumber(checkpoint.waveIndex, 0, 0, maxWaveIndex)),
    fighterId: checkpoint.fighterId,
    hp: finiteNumber(checkpoint.hp, 1, 1),
    meter: finiteNumber(checkpoint.meter, 0, 0, 100),
    ammo: finiteNumber(checkpoint.ammo, 0),
    cash: finiteNumber(checkpoint.cash, 0),
    x: finiteNumber(checkpoint.x, 0),
    frame: Math.round(finiteNumber(checkpoint.frame, 0)),
  };
}

export function migrateSave(value: unknown): SaveData {
  if (!value || typeof value !== "object") return freshSave();
  const raw = value as Partial<SaveData>;
  if (raw.version !== 0 && raw.version !== SAVE_VERSION) return freshSave();
  const fresh = freshSave();
  const upgrades = fresh.upgrades;
  if (raw.upgrades && typeof raw.upgrades === "object") {
    for (const fighter of FIGHTERS) {
      const candidate = raw.upgrades[fighter.id];
      if (!candidate || typeof candidate !== "object") continue;
      for (const upgrade of UPGRADES) {
        upgrades[fighter.id]![upgrade.id] = Math.round(finiteNumber(candidate[upgrade.id], 0, 0, MAX_UPGRADE_TIER));
      }
    }
  }
  const clearedStages = Array.isArray(raw.clearedStages)
    ? [...new Set(raw.clearedStages.filter((stage): stage is number => Number.isInteger(stage) && stage >= 1 && stage <= 12))].sort((a, b) => a - b)
    : [];
  const unlockedFighters = Array.isArray(raw.unlockedFighters)
    ? raw.unlockedFighters.filter((id): id is string => typeof id === "string" && FIGHTERS.some((fighter) => fighter.id === id))
    : fresh.unlockedFighters;
  const availableFighters = [...new Set([...fresh.unlockedFighters, ...unlockedFighters])];
  const selectedFighter = typeof raw.selectedFighter === "string" && availableFighters.includes(raw.selectedFighter)
    ? raw.selectedFighter
    : fresh.selectedFighter;
  return {
    ...fresh,
    cash: Math.round(finiteNumber(raw.cash, 0)),
    upgrades,
    clearedStages,
    unlockedFighters: availableFighters,
    selectedFighter,
    settings: normalizeSettings(raw.settings),
    checkpoint: normalizeCheckpoint(raw.checkpoint, new Set(availableFighters)),
    healingItems: Math.round(finiteNumber(raw.healingItems, 0, 0, 99)),
  };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class SaveStore {
  private data: SaveData;
  private readonly storage: StorageLike | null;

  constructor(storage?: StorageLike | null) {
    try {
      this.storage = storage === undefined ? window.localStorage : storage;
    } catch {
      this.storage = null;
    }
    this.data = this.load();
  }

  get save(): SaveData {
    return this.data;
  }

  private load(): SaveData {
    if (!this.storage) return freshSave();
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      return raw ? migrateSave(JSON.parse(raw) as unknown) : freshSave();
    } catch {
      return freshSave();
    }
  }

  persist(): boolean {
    if (!this.storage) return false;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  replace(data: SaveData): void {
    this.data = migrateSave(data);
  }

  reset(): void {
    this.data = freshSave();
    try {
      this.storage?.removeItem(SAVE_KEY);
    } catch {
      return;
    }
  }
}

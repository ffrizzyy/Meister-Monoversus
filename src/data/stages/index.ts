import { BOSSES } from "../bosses";
import { WAVE_TABLES } from "../waves";

export type EnvironmentId = "city" | "jungle" | "hive" | "mothership";

export interface EnvironmentDef {
  id: EnvironmentId;
  name: string;
  sky: number;
  far: number;
  mid: number;
  ground: number;
  fog: number;
  music: string;
}

export const ENVIRONMENTS: readonly EnvironmentDef[] = [
  { id: "city", name: "Neon City", sky: 0x171a35, far: 0x30305c, mid: 0x24485c, ground: 0x18232e, fog: 0x6c5a8f, music: "city" },
  { id: "jungle", name: "Viper Jungle", sky: 0x112d2b, far: 0x1f5145, mid: 0x2d6b45, ground: 0x173226, fog: 0x78a85c, music: "jungle" },
  { id: "hive", name: "Alien Hive", sky: 0x28152f, far: 0x512449, mid: 0x743055, ground: 0x301a30, fog: 0xb6528d, music: "hive" },
  { id: "mothership", name: "Mothership", sky: 0x0d1728, far: 0x213a58, mid: 0x35566f, ground: 0x152232, fog: 0x6ec6d8, music: "mothership" },
];

export interface StageDef {
  id: number;
  name: string;
  environment: EnvironmentId;
  layers: string[];
  length: number;
  waves: string;
  checkpoints: number[];
  boss: string;
  multipliers: { hp: number; damage: number; cash: number };
  music: string;
  bonus: number;
}

const names = [
  "Neon District", "Factory Row", "Skyline Siege",
  "Vine City", "Sunken Market", "Canopy Spire",
  "Brood Gate", "Royal Nest", "Hive Heart",
  "Docking Bay", "Reactor Core", "Monoversus Throne",
];

export const STAGES: readonly StageDef[] = names.map((name, index) => {
  const id = index + 1;
  const environment: EnvironmentId = id <= 3 ? "city" : id <= 6 ? "jungle" : id <= 9 ? "hive" : "mothership";
  const env = ENVIRONMENTS.find((candidate) => candidate.id === environment)!;
  return {
    id,
    name,
    environment,
    layers: [`${environment}-far`, `${environment}-mid`, `${environment}-ground`],
    length: 1320 + id * 70,
    waves: WAVE_TABLES[index]!.id,
    checkpoints: [0, 1, 2],
    boss: BOSSES[index]!.id,
    multipliers: {
      hp: Number((1 + index * 0.09).toFixed(2)),
      damage: Number((1 + index * 0.07).toFixed(2)),
      cash: Number((1 + index * 0.06).toFixed(2)),
    },
    music: env.music,
    bonus: 120 + id * 25,
  };
});

export function stageById(id: number): StageDef {
  const stage = STAGES.find((candidate) => candidate.id === id);
  if (!stage) throw new Error(`Unknown stage: ${id}`);
  return stage;
}

export function environmentById(id: EnvironmentId): EnvironmentDef {
  const environment = ENVIRONMENTS.find((candidate) => candidate.id === id);
  if (!environment) throw new Error(`Unknown environment: ${id}`);
  return environment;
}

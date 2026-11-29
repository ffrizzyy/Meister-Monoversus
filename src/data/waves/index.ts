import type { WaveDef, WaveTable } from "../../enemies/spawner";

const wave = (
  trigger: WaveDef["trigger"],
  type: string,
  count: number,
  side: WaveDef["side"] = "both",
  spacing = 18,
  delay = 0,
): WaveDef => ({ trigger, type, count, side, spacing, delay });

const content: ReadonlyArray<readonly [string, string, string, number]> = [
  ["drone", "drone", "brute", 4],
  ["drone", "brute", "drone", 5],
  ["brute", "drone", "brute", 5],
  ["leaper", "spitter", "leaper", 5],
  ["spitter", "leaper", "brute", 6],
  ["leaper", "spitter", "leaper", 6],
  ["exploder", "drone", "elite", 6],
  ["elite", "exploder", "spitter", 6],
  ["exploder", "elite", "brute", 7],
  ["drone", "spitter", "elite", 7],
  ["leaper", "elite", "exploder", 7],
  ["elite", "exploder", "elite", 7],
];

export const WAVE_TABLES: readonly WaveTable[] = content.map(([first, second, third, count], index) => {
  const stage = index + 1;
  const length = 1320 + stage * 70;
  return {
    id: `stage-${stage}`,
    waves: [
      wave({ type: "start" }, first, count + Math.floor(index / 4), "both", Math.max(10, 20 - index)),
      wave({ type: "clear" }, second, count + 1 + Math.floor(index / 3), index % 2 === 0 ? "left" : "right", Math.max(9, 18 - index)),
      wave({ type: "x", x: Math.round(length * 0.58) }, third, Math.max(2, count - 1 + Math.floor(index / 4)), "both", Math.max(8, 16 - index)),
    ],
  };
});

export function waveTableById(id: string): WaveTable {
  const table = WAVE_TABLES.find((candidate) => candidate.id === id);
  if (!table) throw new Error(`Unknown wave table: ${id}`);
  return table;
}

import { describe, expect, it } from "vitest";
import { WaveSpawner, type WaveTable } from "../../src/enemies/spawner";

const table: WaveTable = {
  id: "test",
  waves: [
    { trigger: { type: "start" }, type: "drone", count: 2, side: "both", spacing: 2, delay: 0 },
    { trigger: { type: "clear" }, type: "brute", count: 1, side: "right", spacing: 1, delay: 3 },
  ],
};

describe("WaveSpawner", () => {
  it("consumes waves in order and completes only after all spawned aliens die", () => {
    const spawned: string[] = [];
    const spawner = new WaveSpawner(table, (type) => {
      spawned.push(type);
      return true;
    });
    spawner.start();
    for (let frame = 0; frame < 4; frame += 1) spawner.update(frame, 0);
    expect(spawned).toEqual(["drone", "drone"]);
    expect(spawner.complete).toBe(false);
    spawner.onKill();
    expect(spawner.waveIndex).toBe(0);
    spawner.onKill();
    spawner.update(4, 0);
    expect(spawner.waveIndex).toBe(1);
    for (let frame = 5; frame < 10; frame += 1) spawner.update(frame, 0);
    expect(spawned).toEqual(["drone", "drone", "brute"]);
    spawner.onKill();
    spawner.update(10, 0);
    expect(spawner.complete).toBe(true);
  });

  it("defers a spawn when the callback refuses it", () => {
    let attempts = 0;
    const spawner = new WaveSpawner({ id: "one", waves: [table.waves[0]!] }, () => {
      attempts += 1;
      return attempts > 1;
    });
    spawner.start();
    spawner.update(0, 0);
    expect(attempts).toBe(1);
    spawner.update(1, 0);
    expect(attempts).toBe(2);
  });
});

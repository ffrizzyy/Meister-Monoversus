import type { Move } from "../../combat/moves";
import type { EnemyDef } from "../../enemies/schema";

function attack(id: string, startup: number, damage: number, reach: number, recovery: number): Move {
  return {
    id: `${id}-attack`,
    startup,
    active: 3,
    recovery,
    damage,
    hitstun: 14,
    knockback: { x: 2.5, y: 0 },
    hitstop: 4,
    meterGain: 2,
    kind: "enemy",
    hitboxes: [{ from: startup, to: startup + 3, x: 6, y: -28, w: reach, h: 26 }],
  };
}

export const ENEMIES: readonly EnemyDef[] = [
  {
    id: "drone", name: "Skitter Drone", hp: 30, speed: 0.95, damage: 6, cash: 5, weight: 65, behavior: "chase", attackRange: 24, preferredRange: 0,
    color: 0x8bd5ca, accent: 0x2d5964, scale: 0.85, attack: attack("drone", 12, 6, 24, 16),
  },
  {
    id: "brute", name: "Iron Brute", hp: 105, speed: 0.48, damage: 15, cash: 14, weight: 160, behavior: "chase", attackRange: 32, preferredRange: 0,
    color: 0xd98b6a, accent: 0x633b54, scale: 1.25, attack: attack("brute", 18, 15, 32, 26),
  },
  {
    id: "spitter", name: "Acid Spitter", hp: 48, speed: 0.58, damage: 8, cash: 10, weight: 75, behavior: "ranged", attackRange: 150, preferredRange: 105,
    color: 0xb9e769, accent: 0x4d7134, scale: 0.95,
    attack: { ...attack("spitter", 14, 8, 4, 24), projectile: { speed: 3.8, damage: 8, life: 48, radius: 3, color: 0xb9e769 } },
  },
  {
    id: "leaper", name: "Void Leaper", hp: 42, speed: 1.15, damage: 10, cash: 9, weight: 70, behavior: "leaper", attackRange: 85, preferredRange: 0,
    color: 0x9d8cff, accent: 0x41356e, scale: 0.9,
    attack: { ...attack("leaper", 14, 10, 34, 20), moveX: 3.2 },
  },
  {
    id: "exploder", name: "Burst Sac", hp: 34, speed: 1.3, damage: 18, cash: 11, weight: 55, behavior: "exploder", attackRange: 20, preferredRange: 0,
    color: 0xff6b6b, accent: 0x7d2638, scale: 0.9,
    attack: { ...attack("exploder", 12, 18, 46, 8), hitboxes: [{ from: 12, to: 15, x: -12, y: -28, w: 64, h: 48 }] },
  },
  {
    id: "elite", name: "Hive Elite", hp: 240, speed: 0.62, damage: 20, cash: 30, weight: 190, behavior: "elite", attackRange: 38, preferredRange: 0,
    color: 0xe56bd8, accent: 0x572452, scale: 1.4, shield: 90, attack: attack("elite", 20, 20, 40, 28),
  },
];

export function enemyById(id: string): EnemyDef {
  const enemy = ENEMIES.find((candidate) => candidate.id === id);
  if (!enemy) throw new Error(`Unknown enemy: ${id}`);
  return enemy;
}

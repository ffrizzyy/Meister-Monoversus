import type { CombatLoadout } from "../../combat/combatant";
import type { Move } from "../../combat/moves";
import type { BossDef, BossPhase, BossTemplate } from "../../bosses/schema";

export interface BossFactoryConfig {
  id: string;
  name: string;
  title: string;
  template: BossTemplate;
  hp: number;
  color: number;
  accent: number;
  scale?: number;
  reward: number;
  final?: boolean;
  power?: number;
}

function bossMove(id: string, startup: number, damage: number, reach: number, options: Partial<Move> = {}): Move {
  return {
    id,
    startup,
    active: 4,
    recovery: 18,
    damage,
    hitstun: 18,
    knockback: { x: 3, y: 0 },
    hitstop: 6,
    meterGain: 4,
    kind: "boss",
    hitboxes: [{ from: startup, to: startup + 4, x: 8, y: -36, w: reach, h: 42 }],
    ...options,
  };
}

export function createBoss(config: BossFactoryConfig): BossDef {
  const power = config.power ?? 1;
  const id = config.id;
  const rush = bossMove(`${id}-rush`, 18, Math.round(13 * power), 38, { recovery: 20, moveX: 2.2 });
  const heavy = bossMove(`${id}-heavy`, 22, Math.round(20 * power), 50, { recovery: 26, knockback: { x: 5, y: 0 } });
  const air = bossMove(`${id}-air`, 20, Math.round(16 * power), 44, { launcher: true, knockback: { x: 3, y: 6 } });
  const launcher = bossMove(`${id}-launcher`, 24, Math.round(17 * power), 42, { launcher: true, knockback: { x: 3, y: 8 }, recovery: 28 });
  const neutral = bossMove(`${id}-neutral`, 20, Math.round(16 * power), 62, {
    recovery: 24,
    projectile: { speed: 4.5, damage: Math.round(13 * power), life: 52, radius: 4, color: config.accent },
  });
  const forward = bossMove(`${id}-forward`, 20, Math.round(18 * power), 58, { recovery: 24, moveX: 4.5, knockback: { x: 6, y: 0 } });
  const down = bossMove(`${id}-down`, 24, Math.round(19 * power), 74, {
    recovery: 28,
    hitboxes: [{ from: 24, to: 28, x: -18, y: -24, w: 108, h: 42 }],
  });
  const superMove = bossMove(`${id}-super`, 26, Math.round(30 * power), 120, {
    active: 8,
    recovery: 34,
    hitboxes: [{ from: 26, to: 34, x: -24, y: -42, w: 168, h: 72 }],
    knockback: { x: 8, y: 6 },
    launcher: true,
    invulnerable: true,
  });
  const moves: CombatLoadout = {
    light: [rush, heavy],
    heavy,
    air: [air, launcher],
    launcher,
    specials: { neutral, forward, down },
    superMove,
  };
  const thresholds = config.final ? [1, 0.66, 0.33, 0.15] : [1, 0.66, 0.33];
  const phases: BossPhase[] = thresholds.map((threshold, phase) => {
    const attacks = [
      { moveId: rush.id, weight: config.template === "rusher" ? 8 : 5, minDistance: 0, maxDistance: 55 },
      { moveId: heavy.id, weight: phase + 2, minDistance: 0, maxDistance: 70 },
      { moveId: forward.id, weight: config.template === "grappler" ? 7 : 4, minDistance: 35, maxDistance: 150 },
      { moveId: neutral.id, weight: config.template === "zoner" || config.template === "summoner" ? 7 : 2, minDistance: 60, maxDistance: 999 },
      { moveId: down.id, weight: phase + 1, minDistance: 0, maxDistance: 90 },
    ];
    if (phase >= 1) attacks.push({ moveId: launcher.id, weight: 4 + phase, minDistance: 0, maxDistance: 65 });
    if (phase >= 2) attacks.push({ moveId: superMove.id, weight: 3 + phase, minDistance: 0, maxDistance: 130 });
    const phaseDef: BossPhase = { threshold, attacks };
    if (config.template === "summoner" && phase > 0) phaseDef.summon = { type: phase >= 2 ? "elite" : "drone", count: phase + 1 };
    return phaseDef;
  });

  return {
    id,
    name: config.name,
    title: config.title,
    template: config.template,
    hp: config.hp,
    walkSpeed: config.template === "rusher" ? 1.25 : config.template === "grappler" ? 1.05 : 0.85,
    jumpVelocity: 7.5,
    weight: config.template === "grappler" ? 145 : 120,
    color: config.color,
    accent: config.accent,
    scale: config.scale ?? 1.5,
    moves,
    phases,
    reward: config.reward,
    ...(config.final ? { final: true } : {}),
  };
}

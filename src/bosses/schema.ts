import type { CombatLoadout } from "../combat/combatant";
import type { Move } from "../combat/moves";

export type BossTemplate = "rusher" | "zoner" | "grappler" | "summoner";

export interface WeightedAttack {
  moveId: string;
  weight: number;
  minDistance: number;
  maxDistance: number;
}

export interface BossPhase {
  threshold: number;
  attacks: readonly WeightedAttack[];
  summon?: { type: string; count: number };
}

export interface BossDef {
  id: string;
  name: string;
  title: string;
  template: BossTemplate;
  hp: number;
  walkSpeed: number;
  jumpVelocity: number;
  weight: number;
  color: number;
  accent: number;
  scale: number;
  moves: CombatLoadout;
  phases: readonly BossPhase[];
  reward: number;
  final?: boolean;
}

export function bossMoveById(boss: BossDef, id: string): Move {
  const moves = [
    ...boss.moves.light, boss.moves.heavy, ...boss.moves.air, boss.moves.launcher,
    boss.moves.specials.neutral, boss.moves.specials.forward, boss.moves.specials.down, boss.moves.superMove,
  ];
  const move = moves.find((candidate) => candidate.id === id);
  if (!move) throw new Error(`Unknown boss move ${id} on ${boss.id}`);
  return move;
}

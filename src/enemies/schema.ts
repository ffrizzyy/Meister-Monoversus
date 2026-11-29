import type { Move } from "../combat/moves";

export type EnemyBehavior = "chase" | "ranged" | "leaper" | "exploder" | "elite";

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  cash: number;
  weight: number;
  behavior: EnemyBehavior;
  attackRange: number;
  preferredRange: number;
  color: number;
  accent: number;
  scale: number;
  shield?: number;
  attack: Move;
}

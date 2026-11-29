import type { Rng } from "../core/rng";
import type { EnemyDef } from "./schema";
import { WEAPON_PICKUPS } from "../data/pickups";

export type Drop =
  | { type: "cash"; amount: number }
  | { type: "health"; amount: number }
  | { type: "weapon"; boostId: string; name: string; expiresFrames: number };

export function rollDrops(definition: EnemyDef, rng: Rng, cashMultiplier = 1): Drop[] {
  const drops: Drop[] = [{ type: "cash", amount: Math.max(1, Math.round(definition.cash * cashMultiplier + rng.int(-1, 2))) }];
  if (rng.chance(definition.behavior === "elite" ? 0.35 : 0.07)) drops.push({ type: "health", amount: definition.behavior === "elite" ? 35 : 18 });
  if (rng.chance(definition.behavior === "elite" ? 0.2 : 0.025)) {
    const boost = rng.pick(WEAPON_PICKUPS);
    drops.push({ type: "weapon", boostId: boost.id, name: boost.name, expiresFrames: boost.expiresFrames });
  }
  return drops;
}

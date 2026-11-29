import type { DirectionModifier } from "../core/input";
import type { Move } from "./moves";

export interface SpecialSet {
  neutral: Move;
  forward: Move;
  down: Move;
}

export function resolveSpecial(specials: SpecialSet, direction: DirectionModifier): Move {
  return specials[direction];
}

export function canUseSpecial(fighterMeter: number, move: Move, cooldown: number): boolean {
  return cooldown <= 0 && fighterMeter >= (move.meterCost ?? 0);
}

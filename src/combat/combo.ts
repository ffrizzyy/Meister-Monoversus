const SCALING = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4] as const;
export const MIN_DAMAGE_SCALE = 0.4;

export function comboScale(hitIndex: number): number {
  return SCALING[Math.min(Math.max(hitIndex, 0), SCALING.length - 1)] ?? MIN_DAMAGE_SCALE;
}

export function scaledDamage(damage: number, hitIndex: number): number {
  return Math.max(1, Math.round(damage * comboScale(hitIndex)));
}

export function decayHitstun(hitstun: number, consecutiveHits: number): number {
  return Math.max(1, Math.round(hitstun * Math.pow(0.88, Math.min(consecutiveHits, 8))));
}

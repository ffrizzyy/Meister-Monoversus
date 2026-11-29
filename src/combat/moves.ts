export interface Knockback {
  x: number;
  y: number;
}

export interface Hitbox {
  from: number;
  to: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ProjectileSpec {
  speed: number;
  damage: number;
  life: number;
  radius?: number;
  pierce?: boolean;
  gravity?: number;
  color?: number;
}

export type MoveKind = "normal" | "special" | "super" | "enemy" | "boss";

export interface Move {
  id: string;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  hitstun: number;
  knockback: Knockback;
  hitstop: number;
  meterGain: number;
  hitboxes: Hitbox[];
  kind?: MoveKind;
  launcher?: boolean;
  cancelOnHit?: string[];
  meterCost?: number;
  cooldown?: number;
  invulnerable?: boolean;
  moveX?: number;
  moveY?: number;
  projectile?: ProjectileSpec;
  hits?: number;
}

export interface Aabb {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function overlaps(first: Aabb, second: Aabb): boolean {
  return first.x < second.x + second.w && first.x + first.w > second.x && first.y < second.y + second.h && first.y + first.h > second.y;
}

export function moveDuration(move: Move): number {
  return move.startup + move.active + move.recovery;
}

export function isActive(move: Move, frame: number): boolean {
  return frame >= move.startup && frame < move.startup + move.active;
}

export function moveHitboxes(move: Move, frame: number): Hitbox[] {
  return move.hitboxes.filter((hitbox) => frame >= hitbox.from && frame < hitbox.to);
}

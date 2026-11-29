import type { Aabb, Move } from "./moves";

export interface Hurtbox extends Aabb {
  invulnerable: boolean;
}

export function worldHitbox(move: Move, index: number, x: number, y: number, facing: 1 | -1, frame: number): Aabb | null {
  const hitbox = move.hitboxes[index];
  if (!hitbox || frame < hitbox.from || frame >= hitbox.to) return null;
  const left = facing === 1 ? x + hitbox.x : x - hitbox.x - hitbox.w;
  return { x: left, y: y + hitbox.y - hitbox.h / 2, w: hitbox.w, h: hitbox.h };
}

export function hurtbox(x: number, y: number, crouching: boolean, invulnerable = false): Hurtbox {
  const height = crouching ? 28 : 44;
  return { x: x - 10, y: y - height, w: 20, h: height, invulnerable };
}

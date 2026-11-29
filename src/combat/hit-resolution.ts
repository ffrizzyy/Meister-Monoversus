import type { Combatant } from "./combatant";
import type { LiteCombatant } from "./lite";
import { overlaps } from "./moves";
import { worldHitbox } from "./hit";

export interface HitResult {
  damage: number;
  hitstun: number;
  targetId: string | number;
  hitstop: number;
}

export function combatantHitsCombatant(attacker: Combatant, defender: Combatant, frame?: number): HitResult | null {
  if (!attacker.currentMove || attacker.hitstop > 0 || defender.dead) return null;
  const moveFrame = frame ?? attacker.moveFrame;
  if (defender.getHurtbox().invulnerable || attacker.hitTargets.has(defender.id)) return null;
  for (let index = 0; index < attacker.currentMove.hitboxes.length; index += 1) {
    const box = worldHitbox(attacker.currentMove, index, attacker.x, attacker.y, attacker.facing, moveFrame);
    if (box && overlaps(box, defender.getHurtbox())) {
      attacker.hitTargets.add(defender.id);
      attacker.attackConnected = true;
      const result = defender.applyHit(attacker.currentMove, attacker, attacker.comboHits, attacker.outgoingDamageMultiplier(attacker.currentMove));
      attacker.comboHits += 1;
      return { damage: result.damage, hitstun: result.hitstun, targetId: defender.id, hitstop: attacker.currentMove.hitstop };
    }
  }
  return null;
}

export function combatantHitsLite(attacker: Combatant, defender: LiteCombatant): HitResult | null {
  if (!attacker.currentMove || attacker.hitstop > 0 || defender.dead || !defender.active) return null;
  if (defender.getHurtbox().invulnerable || attacker.hitTargets.has(defender.id)) return null;
  for (let index = 0; index < attacker.currentMove.hitboxes.length; index += 1) {
    const box = worldHitbox(attacker.currentMove, index, attacker.x, attacker.y, attacker.facing, attacker.moveFrame);
    if (box && overlaps(box, defender.getHurtbox())) {
      attacker.hitTargets.add(defender.id);
      attacker.attackConnected = true;
      const damage = defender.applyHit(attacker.currentMove, attacker.x, attacker.facing, attacker.outgoingDamageMultiplier(attacker.currentMove));
      attacker.comboHits += 1;
      attacker.meter = Math.min(100, attacker.meter + attacker.currentMove.meterGain);
      return { damage, hitstun: attacker.currentMove.hitstun, targetId: defender.id, hitstop: attacker.currentMove.hitstop };
    }
  }
  return null;
}

export function liteHitsCombatant(attacker: LiteCombatant, defender: Combatant): HitResult | null {
  if (!attacker.move || attacker.hitstop > 0 || defender.dead) return null;
  if (defender.getHurtbox().invulnerable || attacker.hitTargets.has(defender.id)) return null;
  for (let index = 0; index < attacker.move.hitboxes.length; index += 1) {
    const box = worldHitbox(attacker.move, index, attacker.x, attacker.y, attacker.facing, attacker.moveFrame);
    if (box && overlaps(box, defender.getHurtbox())) {
      attacker.hitTargets.add(defender.id);
      const result = defender.applyHit(attacker.move, attacker, attacker.comboHits, attacker.damageMultiplier);
      attacker.hitstop = attacker.move.hitstop;
      return { damage: result.damage, hitstun: result.hitstun, targetId: defender.id, hitstop: attacker.move.hitstop };
    }
  }
  return null;
}

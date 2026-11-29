import { FIGHTERS } from "../data/fighters";
import { WEAPONS } from "../data/weapons";
import type { Move } from "../combat/moves";
import type { FighterDef } from "./schema";

function allMoves(fighter: FighterDef): Move[] {
  return [
    ...fighter.moves.light,
    fighter.moves.heavy,
    ...fighter.moves.air,
    fighter.moves.launcher,
    fighter.moves.specials.neutral,
    fighter.moves.specials.forward,
    fighter.moves.specials.down,
    fighter.moves.superMove,
  ];
}

export function validateFighters(): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const moveIds = new Set<string>();
  const weaponIds = new Set(WEAPONS.map((weapon) => weapon.id));
  for (const fighter of FIGHTERS) {
    if (ids.has(fighter.id)) errors.push(`Duplicate fighter id: ${fighter.id}`);
    ids.add(fighter.id);
    if (fighter.stats.hp <= 0 || fighter.stats.walkSpeed <= 0) errors.push(`${fighter.id}: invalid stats`);
    if (!weaponIds.has(fighter.weapon.id)) errors.push(`${fighter.id}: unknown weapon ${fighter.weapon.id}`);
    if (fighter.weapon.ammoMax <= 0 || fighter.weapon.fireRate <= 0) errors.push(`${fighter.id}: invalid weapon data`);
    for (const move of allMoves(fighter)) {
      if (moveIds.has(move.id)) errors.push(`Duplicate move id: ${move.id}`);
      moveIds.add(move.id);
      if (move.startup < 0 || move.active <= 0 || move.recovery < 0 || move.damage <= 0) errors.push(`${move.id}: invalid frame data`);
      for (const hitbox of move.hitboxes) {
        if (hitbox.from < move.startup || hitbox.to > move.startup + move.active || hitbox.to <= hitbox.from) {
          errors.push(`${move.id}: hitbox outside active frames`);
        }
      }
    }
  }
  if (FIGHTERS.length !== 8) errors.push(`Expected 8 fighters, found ${FIGHTERS.length}`);
  return errors;
}

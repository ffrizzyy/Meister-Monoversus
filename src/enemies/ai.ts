import type { Rng } from "../core/rng";
import type { LiteCombatant } from "../combat/lite";
import type { EnemyDef } from "./schema";
import type { SpatialGrid } from "./grid";
import type { ShotSpec } from "../roster/weapon";

export interface AlienAiEvents {
  projectile?: { spec: ShotSpec; x: number; y: number };
  explosion?: { x: number; damage: number; radius: number };
}

function approach(alien: LiteCombatant, targetX: number, multiplier = 1): void {
  const delta = targetX - alien.x;
  if (Math.abs(delta) < 3) {
    alien.vx = 0;
    return;
  }
  alien.facing = delta >= 0 ? 1 : -1;
  alien.state = "walk";
  alien.vx = alien.facing * alien.speed * multiplier;
  alien.x += alien.vx;
}

export function updateAlienAi(
  alien: LiteCombatant,
  definition: EnemyDef,
  targetX: number,
  rng: Rng,
  detailed: boolean,
  events: AlienAiEvents,
): void {
  if (!alien.active || alien.dead) return;
  alien.step();
  if (alien.hitstop > 0) return;
  if (alien.state === "attack" && alien.move) {
    if (alien.move.projectile && !alien.moveFired && alien.moveFrame >= alien.move.startup) {
      const projectile = alien.move.projectile;
      events.projectile = {
        spec: {
          kind: "projectile", vx: alien.facing * projectile.speed, vy: 0, damage: projectile.damage * alien.damageMultiplier, speed: projectile.speed,
          life: projectile.life, range: projectile.life * projectile.speed, delay: 0, pierce: false, gravity: 0,
          color: projectile.color ?? definition.color, radius: projectile.radius ?? 3,
        },
        x: alien.x + alien.facing * 10,
        y: alien.y - 24,
      };
      alien.moveFired = true;
    }
    if (definition.behavior === "exploder" && !alien.moveFired && alien.moveFrame >= alien.move.startup) {
      events.explosion = { x: alien.x, damage: definition.damage * alien.damageMultiplier, radius: 42 };
      alien.moveFired = true;
    }
    return;
  }
  if (alien.state === "hitstun" || alien.state === "knockdown") return;

  if (alien.aiTimer > 0) alien.aiTimer -= detailed ? 1 : 2;
  if (definition.shield && alien.maxShield > 0 && alien.shield <= 0 && alien.stateFrame % 180 === 0) alien.shield = alien.maxShield;
  const distance = Math.abs(targetX - alien.x);
  const slotOffset = ((alien.slot % 7) - 3) * 7;
  const desiredX = targetX + (alien.slot % 2 === 0 ? slotOffset : -slotOffset);

  if (definition.behavior === "ranged") {
    if (distance < definition.preferredRange - 20) approach(alien, alien.x - alien.facing * 30, 0.8);
    else if (distance > definition.preferredRange + 25) approach(alien, desiredX, 0.75);
    else {
      alien.facing = targetX >= alien.x ? 1 : -1;
      alien.vx = 0;
      alien.state = "idle";
    }
  } else {
    approach(alien, desiredX, definition.behavior === "exploder" ? 1.25 : 1);
  }

  const canAttack = definition.behavior === "ranged" ? distance < definition.attackRange : distance < definition.attackRange;
  if (canAttack && alien.aiTimer <= 0) {
    alien.beginMove(definition.attack);
    alien.moveFired = false;
    alien.aiTimer = definition.attack.startup + definition.attack.active + definition.attack.recovery + rng.int(18, 42);
  }
}

export function separateAliens(grid: SpatialGrid, aliens: readonly LiteCombatant[], minimum = 7): void {
  for (const alien of aliens) {
    if (!alien.active || alien.dead || alien.state === "attack") continue;
    grid.query(alien.x, minimum, (other) => {
      if (other.id <= alien.id || !other.active || other.dead) return;
      const delta = other.x - alien.x;
      if (Math.abs(delta) >= minimum) return;
      const push = (minimum - Math.abs(delta)) * 0.5;
      const direction = delta === 0 ? (alien.id % 2 === 0 ? 1 : -1) : Math.sign(delta);
      alien.x -= direction * push;
      other.x += direction * push;
    });
  }
}

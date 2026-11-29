import { FixedPool } from "../core/pool";
import { LiteCombatant } from "../combat/lite";
import { enemyById } from "../data/enemies";
import type { EnemyDef } from "./schema";

export class AlienPool {
  private readonly pool: FixedPool<LiteCombatant>;
  readonly aliens: LiteCombatant[];

  constructor(readonly capacity = 400) {
    this.aliens = [];
    let nextId = 0;
    this.pool = new FixedPool(capacity, () => {
      const alien = new LiteCombatant({ id: nextId, hp: 1, x: 0 });
      nextId += 1;
      this.aliens.push(alien);
      return alien;
    });
  }

  get active(): number {
    return this.pool.active;
  }

  spawn(type: string, x: number, hpMultiplier = 1, damageMultiplier = 1, cashMultiplier = 1): LiteCombatant | null {
    const definition = enemyById(type);
    const alien = this.pool.acquire();
    if (!alien) return null;
    const hp = Math.round(definition.hp * hpMultiplier);
    alien.spawn(type, hp, x);
    alien.speed = definition.speed;
    alien.weight = definition.weight;
    alien.cash = Math.round(definition.cash * cashMultiplier);
    alien.damageMultiplier = damageMultiplier;
    alien.shield = Math.round((definition.shield ?? 0) * hpMultiplier);
    alien.maxShield = alien.shield;
    return alien;
  }

  release(alien: LiteCombatant): void {
    if (alien.active) this.pool.release(alien);
    alien.active = false;
  }

  clear(): void {
    for (const alien of this.aliens) {
      if (alien.active) this.release(alien);
    }
  }
}

export function enemyDefinition(alien: LiteCombatant): EnemyDef {
  return enemyById(alien.type);
}

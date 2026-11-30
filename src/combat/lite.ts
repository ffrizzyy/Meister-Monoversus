import type { Move } from "./moves";
import type { LiteState } from "./states";
import { hurtbox, type Hurtbox } from "./hit";
import { scaledDamage } from "./combo";

export interface LiteCombatantOptions {
  id: number;
  hp: number;
  x: number;
  y?: number;
  speed?: number;
  weight?: number;
}

export class LiteCombatant {
  id: number;
  type = "";
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  speed: number;
  weight: number;
  state: LiteState = "idle";
  stateFrame = 0;
  stateTimer = 0;
  move: Move | null = null;
  moveFrame = 0;
  hitstop = 0;
  invulnerable = 0;
  active = false;
  aiTimer = 0;
  slot = 0;
  cash = 0;
  meter = 0;
  comboHits = 0;
  shield = 0;
  maxShield = 0;
  damageMultiplier = 1;
  moveFired = false;
  killCounted = false;
  readonly hitTargets = new Set<string | number>();

  constructor(options: LiteCombatantOptions) {
    this.id = options.id;
    this.hp = options.hp;
    this.maxHp = options.hp;
    this.x = options.x;
    this.y = options.y ?? 0;
    this.speed = options.speed ?? 0.65;
    this.weight = options.weight ?? 80;
  }

  get dead(): boolean {
    return this.state === "dead";
  }

  getHurtbox(crouching = false): Hurtbox {
    return hurtbox(this.x, this.y, crouching, this.invulnerable > 0);
  }

  spawn(type: string, hp: number, x: number): void {
    this.type = type;
    this.hp = hp;
    this.maxHp = hp;
    this.x = x;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.state = "idle";
    this.stateFrame = 0;
    this.stateTimer = 0;
    this.move = null;
    this.moveFrame = 0;
    this.shield = 0;
    this.maxShield = 0;
    this.damageMultiplier = 1;
    this.moveFired = false;
    this.killCounted = false;
    this.hitstop = 0;
    this.invulnerable = 0;
    this.active = true;
    this.aiTimer = 0;
    this.hitTargets.clear();
  }

  beginMove(move: Move): void {
    this.state = "attack";
    this.stateFrame = 0;
    this.move = move;
    this.moveFrame = 0;
    this.moveFired = false;
    this.vx = 0;
    this.hitTargets.clear();
  }

  step(): void {
    if (!this.active) return;
    this.stateFrame += 1;
    if (this.invulnerable > 0) this.invulnerable -= 1;
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }
    if (this.state === "attack" && this.move) {
      this.moveFrame += 1;
      if (this.moveFrame >= this.move.startup + this.move.active + this.move.recovery) {
        this.move = null;
        this.state = "idle";
      }
      return;
    }
    if (this.state === "hitstun") {
      this.stateTimer -= 1;
      this.vx *= 0.86;
      this.x += this.vx;
      if (this.stateTimer <= 0) this.state = "idle";
    }
  }

  applyRawDamage(damage: number, sourceX: number, sourceFacing: 1 | -1, hitstop = 2): number {
    if (this.invulnerable > 0 || this.dead) return 0;
    let remaining = Math.max(1, Math.round(damage));
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, remaining);
      this.shield -= absorbed;
      remaining -= absorbed;
    }
    this.hp = Math.max(0, this.hp - remaining);
    this.hitstop = hitstop;
    this.facing = sourceX <= this.x ? 1 : -1;
    this.vx = sourceFacing * 2 / Math.max(0.5, this.weight / 100);
    this.state = "hitstun";
    this.stateTimer = 8;
    if (this.hp <= 0) {
      this.state = "dead";
      this.move = null;
    }
    return Math.max(1, Math.round(damage));
  }

  applyHit(move: Move, attackerX: number, attackerFacing: 1 | -1, damageMultiplier = 1): number {
    if (this.invulnerable > 0 || this.dead) return 0;
    const rawDamage = scaledDamage(move.damage * damageMultiplier, this.stateFrame < 3 ? 1 : 0);
    let damage = rawDamage;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, damage);
      this.shield -= absorbed;
      damage -= absorbed;
    }
    this.hp = Math.max(0, this.hp - damage);
    this.hitstop = move.hitstop;
    this.facing = attackerX <= this.x ? 1 : -1;
    this.vx = attackerFacing * move.knockback.x / Math.max(0.5, this.weight / 100);
    if (move.launcher || move.knockback.y > 0) {
      this.vy = -move.knockback.y;
      this.y = -1;
      this.state = "knockdown";
    } else {
      this.state = "hitstun";
      this.stateTimer = Math.max(4, move.hitstun);
    }
    if (this.hp <= 0) {
      this.state = "dead";
      this.move = null;
    }
    return damage;
  }
}

import { FixedPool } from "../core/pool";
import type { WeaponDef } from "./schema";

export interface WeaponBoost {
  id: string;
  name: string;
  damageMultiplier: number;
  fireRateMultiplier: number;
  expiresFrames: number;
  pierce?: boolean;
}

export interface ShotSpec {
  kind: "projectile" | "beam" | "deploy";
  vx: number;
  vy: number;
  damage: number;
  speed: number;
  life: number;
  range: number;
  delay: number;
  pierce: boolean;
  gravity: number;
  color: number;
  radius: number;
}

export class WeaponState {
  ammo: number;
  cooldown = 0;
  ammoRegenMultiplier = 1;
  private regenCarry = 0;

  constructor(readonly weapon: WeaponDef) {
    this.ammo = weapon.ammoMax;
  }

  update(): void {
    if (this.cooldown > 0) this.cooldown -= 1;
    this.regenCarry += this.weapon.ammoRegen * this.ammoRegenMultiplier / 60;
    const regenerated = Math.floor(this.regenCarry);
    if (regenerated > 0) {
      this.ammo = Math.min(this.weapon.ammoMax, this.ammo + regenerated);
      this.regenCarry -= regenerated;
    }
  }

  fire(facing: 1 | -1, boost?: WeaponBoost): ShotSpec[] | null {
    if (this.cooldown > 0 || this.ammo < 1) return null;
    this.ammo -= 1;
    this.cooldown = Math.max(1, Math.round(this.weapon.fireRate * (boost?.fireRateMultiplier ?? 1)));
    return createShots(this.weapon, facing, boost);
  }

  refill(): void {
    this.ammo = this.weapon.ammoMax;
    this.cooldown = 0;
    this.regenCarry = 0;
  }
}

export function createShots(weapon: WeaponDef, facing: 1 | -1, boost?: WeaponBoost): ShotSpec[] {
  const damage = Math.max(1, Math.round(weapon.damage * (boost?.damageMultiplier ?? 1)));
  const life = Math.ceil((weapon.range / Math.max(1, weapon.speed)) * 1.4);
  const base: ShotSpec = {
    kind: weapon.pattern === "beam" ? "beam" : weapon.pattern === "deploy" ? "deploy" : "projectile",
    vx: facing * weapon.speed,
    vy: 0,
    damage,
    speed: weapon.speed,
    life: weapon.pattern === "deploy" ? 360 : Math.max(12, life),
    range: weapon.range,
    delay: 0,
    pierce: boost?.pierce ?? weapon.pierce ?? false,
    gravity: weapon.pattern === "arc" ? 0.14 : 0,
    color: weapon.color ?? 0xffffff,
    radius: weapon.pattern === "arc" ? 4 : 2,
  };

  if (weapon.pattern === "spread") {
    const pellets = weapon.pellets ?? 4;
    return Array.from({ length: pellets }, (_, index) => {
      const spread = pellets === 1 ? 0 : (index / (pellets - 1) - 0.5) * 0.5;
      return { ...base, vx: Math.cos(spread) * facing * weapon.speed, vy: Math.sin(spread) * weapon.speed };
    });
  }
  if (weapon.pattern === "burst") {
    const count = weapon.pellets ?? 3;
    return Array.from({ length: count }, (_, index) => ({
      ...base,
      delay: index * 4,
      vx: facing * weapon.speed,
      vy: (index - (count - 1) / 2) * 0.35,
    }));
  }
  if (weapon.pattern === "arc") return [{ ...base, vy: -2.6, life: 70 }];
  if (weapon.pattern === "beam") return [{ ...base, life: 1, range: weapon.range, radius: 7 }];
  if (weapon.pattern === "deploy") return [{ ...base, damage: 0, vx: 0, vy: 0 }];
  return [base];
}

export class Projectile {
  active = false;
  owner: "player" | "enemy" = "player";
  kind: "projectile" | "beam" | "deploy" = "projectile";
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  damage = 0;
  life = 0;
  range = 0;
  travelled = 0;
  gravity = 0;
  pierce = false;
  delay = 0;
  color = 0xffffff;
  radius = 2;
  readonly hitTargets = new Set<string | number>();

  reset(): void {
    this.active = false;
    this.delay = 0;
    this.travelled = 0;
    this.hitTargets.clear();
  }

  spawn(spec: ShotSpec, x: number, y: number, owner: "player" | "enemy"): void {
    this.active = true;
    this.owner = owner;
    this.kind = spec.kind;
    this.x = x;
    this.y = y;
    this.vx = spec.vx;
    this.vy = spec.vy;
    this.damage = spec.damage;
    this.life = spec.life;
    this.range = spec.range;
    this.gravity = spec.gravity;
    this.pierce = spec.pierce;
    this.delay = spec.delay;
    this.color = spec.color;
    this.radius = spec.radius;
  }

  registerHit(target: string | number): boolean {
    if (this.hitTargets.has(target)) return false;
    this.hitTargets.add(target);
    return true;
  }

  update(): boolean {
    if (!this.active) return false;
    if (this.delay > 0) {
      this.delay -= 1;
      return true;
    }
    this.vy += this.gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.travelled += Math.abs(this.vx) + Math.abs(this.vy);
    this.life -= 1;
    return this.life > 0 && this.travelled <= this.range && this.y <= 4;
  }
}

export class ProjectilePool {
  private readonly pool: FixedPool<Projectile>;
  private readonly available: Projectile[];
  readonly items: readonly Projectile[];

  constructor(readonly capacity = 300) {
    this.items = Array.from({ length: capacity }, () => new Projectile());
    this.available = [...this.items];
    this.pool = new FixedPool(capacity, () => this.available.shift() ?? new Projectile(), (projectile) => {
      projectile.reset();
      this.available.push(projectile);
    });
  }

  get active(): number {
    return this.pool.active;
  }

  spawn(spec: ShotSpec, x: number, y: number, owner: "player" | "enemy"): Projectile | null {
    const projectile = this.pool.acquire();
    if (!projectile) return null;
    projectile.spawn(spec, x, y, owner);
    return projectile;
  }

  release(projectile: Projectile): void {
    if (projectile.active) this.pool.release(projectile);
    projectile.active = false;
  }
}

export class Deployable {
  active = false;
  x = 0;
  y = 0;
  life = 0;
  cooldown = 0;
  damage = 6;

  spawn(x: number, y: number): void {
    this.active = true;
    this.x = x;
    this.y = y;
    this.life = 480;
    this.cooldown = 12;
  }

  update(): boolean {
    if (!this.active) return false;
    this.life -= 1;
    if (this.cooldown > 0) this.cooldown -= 1;
    return this.life > 0;
  }
}

export class DeployablePool {
  private readonly pool: FixedPool<Deployable>;
  private readonly available: Deployable[];
  readonly items: readonly Deployable[];

  constructor(readonly capacity = 12) {
    this.items = Array.from({ length: capacity }, () => new Deployable());
    this.available = [...this.items];
    this.pool = new FixedPool(capacity, () => this.available.shift() ?? new Deployable(), (deployable) => {
      deployable.active = false;
      this.available.push(deployable);
    });
  }

  get active(): number {
    return this.pool.active;
  }

  spawn(x: number, y: number): Deployable | null {
    const deployable = this.pool.acquire();
    if (!deployable) return null;
    deployable.spawn(x, y);
    return deployable;
  }

  release(deployable: Deployable): void {
    if (deployable.active) this.pool.release(deployable);
    deployable.active = false;
  }
}

import { InputBuffer, type DirectionModifier, type InputSnapshot, type PlayerIndex } from "../core/input";
import { decayHitstun, scaledDamage } from "./combo";
import { hurtbox, type Hurtbox } from "./hit";
import { addMeter, spendMeter } from "./meter";
import { isActive, moveDuration, type Move } from "./moves";
import { canTransition, type CombatState } from "./states";

export interface CombatLoadout {
  light: readonly Move[];
  heavy: Move;
  air: readonly Move[];
  launcher: Move;
  specials: { neutral: Move; forward: Move; down: Move };
  superMove: Move;
}

export interface CombatantOptions {
  id: string;
  hp: number;
  walkSpeed: number;
  jumpVelocity: number;
  weight: number;
  playerIndex?: PlayerIndex;
  x?: number;
  y?: number;
  facing?: 1 | -1;
}

export type CombatEvent =
  | { type: "move"; move: Move }
  | { type: "land" }
  | { type: "death" };

export interface HitSource {
  x: number;
  facing: 1 | -1;
  meter: number;
  comboHits: number;
  hitstop: number;
  meterGainMultiplier?: number;
}

const ATTACK_MOVE_SCALE = 0.35;

export class Combatant implements HitSource {
  readonly id: string;
  readonly playerIndex: PlayerIndex;
  readonly maxHp: number;
  readonly walkSpeed: number;
  readonly jumpVelocity: number;
  readonly weight: number;
  readonly buffer = new InputBuffer();
  hp: number;
  meter = 0;
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  facing: 1 | -1;
  state: CombatState = "idle";
  stateFrame = 0;
  stateTimer = 0;
  currentMove: Move | null = null;
  moveFrame = 0;
  hitstop = 0;
  invulnerableFrames = 0;
  attackConnected = false;
  comboHits = 0;
  specialCooldown = 0;
  damageMultiplier = 1;
  specialDamageMultiplier = 1;
  meterGainMultiplier = 1;
  readonly hitTargets = new Set<string | number>();

  constructor(
    readonly loadout: CombatLoadout,
    options: CombatantOptions,
  ) {
    this.id = options.id;
    this.playerIndex = options.playerIndex ?? 0;
    this.maxHp = options.hp;
    this.hp = options.hp;
    this.walkSpeed = options.walkSpeed;
    this.jumpVelocity = options.jumpVelocity;
    this.weight = options.weight;
    this.x = options.x ?? 0;
    this.y = options.y ?? 0;
    this.facing = options.facing ?? 1;
  }

  get dead(): boolean {
    return this.state === "dead";
  }

  get crouching(): boolean {
    return this.state === "crouch";
  }

  get grounded(): boolean {
    return this.state !== "jumpUp" && this.state !== "jumpDown" && this.state !== "airHitstun" && this.state !== "knockdown";
  }

  getHurtbox(): Hurtbox {
    return hurtbox(this.x, this.y, this.crouching, this.invulnerableFrames > 0 || this.state === "getUp");
  }

  faceTarget(targetX: number): void {
    if (this.state === "idle" || this.state === "walk") this.facing = targetX >= this.x ? 1 : -1;
  }

  setState(next: CombatState): void {
    if (!canTransition(this.state, next)) throw new Error(`Invalid combat transition: ${this.state} -> ${next}`);
    this.state = next;
    this.stateFrame = 0;
  }

  queueInput(snapshot: InputSnapshot, frame: number): void {
    for (const action of snapshot.pressed) {
      this.buffer.push(action, frame, this.directionModifier(snapshot));
    }
  }

  directionModifier(snapshot: InputSnapshot): DirectionModifier {
    if (snapshot.held.has("crouch")) return "down";
    const forward: "left" | "right" = this.facing === 1 ? "right" : "left";
    return snapshot.held.has(forward) ? "forward" : "neutral";
  }

  private normalMove(action: "light" | "heavy"): Move | null {
    if (this.state === "jumpUp" || this.state === "jumpDown" || this.y < 0) {
      return action === "light" ? this.loadout.air[0] ?? null : this.loadout.air[1] ?? this.loadout.air[0] ?? null;
    }
    if (action === "light") {
      const nextIndex = this.state === "attack" ? this.comboHits % this.loadout.light.length : 0;
      return this.loadout.light[nextIndex] ?? this.loadout.light[0] ?? null;
    }
    if (this.state === "crouch") return this.loadout.launcher;
    return this.loadout.heavy;
  }

  startMove(move: Move): void {
    this.setState("attack");
    this.currentMove = move;
    this.moveFrame = 0;
    this.attackConnected = false;
    this.hitTargets.clear();
    this.vx = 0;
    if (move.launcher || move.id === this.loadout.heavy.id) this.comboHits = 0;
    if (move.invulnerable) this.invulnerableFrames = move.startup;
  }

  private tryBufferedMove(frame: number): boolean {
    if (this.state === "attack" && this.currentMove) {
      const candidates: Array<{ action: "light" | "heavy" | "special" | "super"; move: Move }> = [];
      if (this.buffer.canConsume("light", frame)) {
        const move = this.normalMove("light");
        if (move) candidates.push({ action: "light", move });
      }
      if (this.buffer.canConsume("heavy", frame)) {
        const move = this.normalMove("heavy");
        if (move) candidates.push({ action: "heavy", move });
      }
      if (this.buffer.canConsume("special", frame)) {
        const move = this.loadout.specials[this.buffer.direction("special")];
        if (this.meter >= (move.meterCost ?? 0) && this.specialCooldown <= 0) candidates.push({ action: "special", move });
      }
      if (this.buffer.canConsume("super", frame) && this.meter >= 100) candidates.push({ action: "super", move: this.loadout.superMove });
      const candidate = candidates.find(({ move }) => this.currentMove?.cancelOnHit?.includes(move.id));
      if (candidate) {
        this.buffer.consume(candidate.action, frame);
        if (candidate.action === "super") this.meter = spendMeter(this.meter, 100);
        else if (candidate.move.meterCost) this.meter = spendMeter(this.meter, candidate.move.meterCost);
        this.startMove(candidate.move);
        return true;
      }
      return false;
    }

    if (this.state !== "idle" && this.state !== "walk" && this.state !== "crouch" && this.state !== "jumpUp" && this.state !== "jumpDown") return false;
    if (this.buffer.canConsume("jump", frame) && (this.state === "idle" || this.state === "walk" || this.state === "crouch")) {
      this.buffer.consume("jump", frame);
      this.setState("jumpUp");
      this.vy = -this.jumpVelocity;
      return true;
    }
    if (this.buffer.canConsume("super", frame) && this.meter >= 100) {
      this.buffer.consume("super", frame);
      this.meter = spendMeter(this.meter, 100);
      this.startMove(this.loadout.superMove);
      return true;
    }
    if (this.buffer.canConsume("special", frame)) {
      const direction = this.buffer.direction("special");
      const move = this.loadout.specials[direction];
      if (this.meter >= (move.meterCost ?? 0) && this.specialCooldown <= 0) {
        this.buffer.consume("special", frame);
        this.meter = spendMeter(this.meter, move.meterCost ?? 0);
        this.specialCooldown = move.cooldown ?? 0;
        this.startMove(move);
        return true;
      }
    }
    if (this.buffer.canConsume("light", frame)) {
      const move = this.normalMove("light");
      if (move) {
        this.buffer.consume("light", frame);
        this.startMove(move);
        return true;
      }
    }
    if (this.buffer.canConsume("heavy", frame)) {
      const move = this.normalMove("heavy");
      if (move) {
        this.buffer.consume("heavy", frame);
        this.startMove(move);
        return true;
      }
    }
    return false;
  }

  step(snapshot: InputSnapshot, frame: number): CombatEvent[] {
    const events: CombatEvent[] = [];
    if (this.dead) return events;
    this.stateFrame += 1;
    if (this.specialCooldown > 0) this.specialCooldown -= 1;
    if (this.invulnerableFrames > 0) this.invulnerableFrames -= 1;
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return events;
    }

    this.updatePhysics(snapshot, events);
    this.updateMoveState(frame, events);
    this.tryBufferedMove(frame);
    return events;
  }

  private updatePhysics(snapshot: InputSnapshot, events: CombatEvent[]): void {
    if (this.state === "hitstun") {
      this.stateTimer -= 1;
      if (this.stateTimer <= 0) this.setState("idle");
      this.x += this.vx;
      this.vx *= 0.86;
      return;
    }
    if (this.state === "airHitstun") {
      this.vy += 0.55;
      this.x += this.vx;
      this.y += this.vy;
      if (this.y >= 0) {
        this.y = 0;
        this.vy = 0;
        this.vx = 0;
        this.setState("knockdown");
      }
      return;
    }
    if (this.state === "knockdown") {
      this.vy += 0.55;
      this.x += this.vx;
      this.y += this.vy;
      this.vx *= 0.92;
      if (this.y >= 0) {
        this.y = 0;
        this.vy = 0;
        this.vx = 0;
        this.setState("getUp");
        this.stateTimer = 24;
        this.invulnerableFrames = 24;
      }
      return;
    }
    if (this.state === "getUp") {
      this.stateTimer -= 1;
      if (this.stateTimer <= 0) this.setState("idle");
      return;
    }

    const direction = snapshot.held.has("left") ? -1 : snapshot.held.has("right") ? 1 : 0;
    const airborne = this.state === "jumpUp" || this.state === "jumpDown";
    if ((airborne || (this.state === "attack" && this.y < 0))) {
      if (direction !== 0) this.vx = direction * this.walkSpeed;
      this.vy += 0.55;
      this.y += this.vy;
      this.x += this.vx;
      if (this.vy >= 0 && this.state === "jumpUp") this.setState("jumpDown");
      if (this.y >= 0) {
        this.y = 0;
        this.vy = 0;
        this.vx = 0;
        if (this.state === "attack") this.currentMove = null;
        this.setState("idle");
        events.push({ type: "land" });
      }
      return;
    }

    if (this.state === "attack") {
      const move = this.currentMove;
      const canMove = move !== null && (move.kind === undefined || move.kind === "normal") && !snapshot.held.has("crouch");
      this.vx = canMove && direction !== 0 ? direction * this.walkSpeed * ATTACK_MOVE_SCALE : 0;
      this.x += this.vx;
      return;
    }

    if (this.state === "idle" || this.state === "walk" || this.state === "crouch") {
      if (snapshot.held.has("crouch")) {
        this.setState("crouch");
        this.vx = 0;
      } else if (direction !== 0) {
        if (this.state !== "walk") this.setState("walk");
        this.facing = direction === 1 ? 1 : -1;
        this.vx = direction * this.walkSpeed;
        this.x += this.vx;
      } else {
        if (this.state !== "idle") this.setState("idle");
        this.vx = 0;
      }
    }
  }

  private updateMoveState(frame: number, events: CombatEvent[]): void {
    if (this.state !== "attack" || !this.currentMove) return;
    const move = this.currentMove;
    if (move.moveX && isActive(move, this.moveFrame)) this.x += this.facing * move.moveX;
    if (move.moveY && isActive(move, this.moveFrame)) {
      this.vy = move.moveY;
      this.y += move.moveY;
    }
    this.moveFrame += 1;
    if (this.moveFrame >= moveDuration(move)) {
      this.currentMove = null;
      this.setState("idle");
      this.comboHits = 0;
    }
    events.push({ type: "move", move });
  }

  outgoingDamageMultiplier(move: Move): number {
    return move.kind === "special" || move.kind === "super" ? this.specialDamageMultiplier : this.damageMultiplier;
  }

  outgoingDamage(move: Move): number {
    return move.damage * this.outgoingDamageMultiplier(move);
  }

  applyHit(move: Move, attacker: HitSource, hitIndex: number, damageMultiplier = 1): { damage: number; hitstun: number; blocked: boolean } {
    if (this.invulnerableFrames > 0 || this.state === "getUp" || this.dead) return { damage: 0, hitstun: 0, blocked: true };
    const damage = scaledDamage(move.damage * damageMultiplier, hitIndex);
    const hitstun = decayHitstun(move.hitstun, this.comboHits);
    this.hp = Math.max(0, this.hp - damage);
    this.meter = addMeter(this.meter, damage * 0.35 * this.meterGainMultiplier);
    attacker.meter = addMeter(attacker.meter, move.meterGain * (attacker.meterGainMultiplier ?? 1));
    this.hitstop = move.hitstop;
    attacker.hitstop = move.hitstop;
    this.comboHits += 1;
    this.facing = attacker.x <= this.x ? 1 : -1;
    const resistance = Math.max(0.5, this.weight / 100);
    this.vx = attacker.facing * move.knockback.x / resistance;
    if (move.launcher || move.knockback.y > 0) {
      this.vy = -move.knockback.y / resistance;
      this.y = Math.min(this.y, -1);
      this.setState("airHitstun");
    } else if (!this.grounded) {
      this.setState("airHitstun");
    } else {
      this.setState("hitstun");
      this.stateTimer = hitstun;
    }
    if (this.hp <= 0) {
      this.currentMove = null;
      this.setState("dead");
    }
    return { damage, hitstun, blocked: false };
  }

  applyRawDamage(damage: number, sourceX: number, sourceFacing: 1 | -1, hitstop = 3): number {
    if (this.invulnerableFrames > 0 || this.state === "getUp" || this.dead) return 0;
    const actual = Math.max(1, Math.round(damage));
    this.hp = Math.max(0, this.hp - actual);
    this.meter = addMeter(this.meter, actual * 0.35 * this.meterGainMultiplier);
    this.hitstop = hitstop;
    this.currentMove = null;
    this.facing = sourceX <= this.x ? 1 : -1;
    this.vx = sourceFacing * 2.5 / Math.max(0.5, this.weight / 100);
    if (this.grounded) {
      this.setState("hitstun");
      this.stateTimer = 10;
    } else {
      this.setState("airHitstun");
    }
    if (this.hp <= 0) this.setState("dead");
    return actual;
  }

  heal(amount: number): void {
    this.hp = Math.min(this.maxHp, Math.max(0, this.hp + amount));
  }
}

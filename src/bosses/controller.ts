import type { InputSnapshot } from "../core/input";
import type { Combatant } from "../combat/combatant";
import type { BossDef, WeightedAttack } from "./schema";
import { bossMoveById } from "./schema";

export type BossAiEvent =
  | { type: "phase"; phase: number; summon?: { type: string; count: number } }
  | { type: "attack"; moveId: string };

export class BossController {
  phaseIndex = 0;
  cooldown = 45;
  reaction = 0;
  transitionTimer = 0;
  private readonly input: InputSnapshot = { held: new Set(), pressed: new Set(), released: new Set() };

  constructor(
    readonly boss: Combatant,
    readonly definition: BossDef,
    private readonly rng: { next(): number },
  ) {}

  get phase() {
    return this.definition.phases[this.phaseIndex];
  }

  private chooseAttack(distance: number): WeightedAttack | null {
    const candidates = this.phase?.attacks.filter((attack) => distance >= attack.minDistance && distance <= attack.maxDistance) ?? [];
    const total = candidates.reduce((sum, attack) => sum + attack.weight, 0);
    if (total <= 0) return null;
    let roll = this.rng.next() * total;
    for (const attack of candidates) {
      roll -= attack.weight;
      if (roll <= 0) return attack;
    }
    return candidates[candidates.length - 1] ?? null;
  }

  private updatePhase(): BossAiEvent | null {
    const ratio = this.boss.hp / this.boss.maxHp;
    const nextPhase = this.definition.phases.findIndex((phase, index) => index > this.phaseIndex && ratio <= phase.threshold);
    if (nextPhase < 0) return null;
    this.phaseIndex = nextPhase;
    this.transitionTimer = 36;
    this.boss.invulnerableFrames = 36;
    this.boss.currentMove = null;
    if (this.boss.state === "attack" || this.boss.state === "hitstun") this.boss.setState("idle");
    const phase = this.definition.phases[nextPhase]!;
    return phase.summon ? { type: "phase", phase: nextPhase, summon: phase.summon } : { type: "phase", phase: nextPhase };
  }

  update(target: Combatant, frame: number): { input: InputSnapshot; events: BossAiEvent[] } {
    const events: BossAiEvent[] = [];
    const phaseEvent = this.updatePhase();
    if (phaseEvent) events.push(phaseEvent);
    (this.input.held as Set<"left" | "right">).clear();

    if (this.boss.dead || this.transitionTimer > 0) {
      this.transitionTimer = Math.max(0, this.transitionTimer - 1);
      return { input: this.input, events };
    }
    if (this.cooldown > 0) this.cooldown -= 1;
    const distance = Math.abs(target.x - this.boss.x);
    const direction = target.x >= this.boss.x ? 1 : -1;
    const preferred = this.definition.template === "zoner" ? 105 : this.definition.template === "summoner" ? 85 : 28;
    if (this.boss.state !== "attack" && this.boss.state !== "hitstun" && this.boss.state !== "airHitstun") {
      if (distance > preferred + 12) (this.input.held as Set<"left" | "right">).add(direction === 1 ? "right" : "left");
      else if (distance < preferred - 18 && this.definition.template !== "rusher") (this.input.held as Set<"left" | "right">).add(direction === 1 ? "left" : "right");
    }

    const actionable = this.boss.state === "idle" || this.boss.state === "walk" || this.boss.state === "crouch";
    if (actionable && this.cooldown <= 0) {
      if (this.reaction <= 0) this.reaction = this.definition.template === "rusher" ? 10 : 18;
      this.reaction -= 1;
      if (this.reaction <= 0) {
        const attack = this.chooseAttack(distance);
        if (attack) {
          const move = bossMoveById(this.definition, attack.moveId);
          this.boss.facing = direction === 1 ? 1 : -1;
          this.boss.startMove(move);
          this.cooldown = move.startup + move.active + move.recovery + 24;
          this.reaction = 0;
          events.push({ type: "attack", moveId: move.id });
        }
      }
    }
    void frame;
    return { input: this.input, events };
  }
}

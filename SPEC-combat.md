# Spec: combat

**Module id:** `combat` | **Depends on:** `core-loop` | **Parent:** SPEC.md

## Objective
Frame-based fighting-game combat for the player, enemies and bosses: a state machine, hitboxes/hurtboxes, combos, one-button specials, super meter and hit-stop. Pure logic, data-driven.

## Fighter state machine
States: `idle, walk, jumpUp, jumpDown, crouch, attack, hitstun, airHitstun, knockdown, getUp, dead`. Transitions are explicit and tested. **No blocking in v1** (ask first before adding). Player fighters and bosses use the full `Combatant`, driven by a controller (human input or AI). Swarm aliens use `LiteCombatant`, a reduced state set (`idle, walk, attack, hitstun, knockdown, dead`) stored in pooled flat structures with no per-step allocation, so hundreds can run at 60 FPS. Both share the same `Move` data, hit resolution and hit-stop code.

## Move data
```ts
export interface Move {
  id: string;
  startup: number; active: number; recovery: number;   // frames
  damage: number; hitstun: number; knockback: { x: number; y: number };
  hitstop: number;                 // frames both sides freeze on hit (4-8)
  launcher?: boolean;              // sends target airborne
  cancelOnHit?: string[];          // move ids it may cancel into once it connects
  hitboxes: { from: number; to: number; x: number; y: number; w: number; h: number }[];
  meterGain: number;
}
```

## Requirements
1. **Normals:** `light` (fast, chainable x3), `heavy` (slow, launcher on crouch+heavy), in air `light`/`heavy`.
2. **Combos:** light chain; light to heavy cancel on hit; launcher then air juggle. Damage scaling per hit: 100%, 90%, 80%, 70%, floor 40%. Hitstun decays so juggles end.
3. **Hit resolution:** AABB hitbox vs hurtbox each step. A move instance hits each target at most once (`hitId`). Order is deterministic (sorted by entity id).
4. **Hit-stop:** on hit both attacker and defender freeze for `hitstop` frames; emits `onHit` event for presentation (shake, flash, sound).
5. **Specials (one button):** `special` with direction at press time gives three specials per fighter: neutral, forward, down. Specials may cost meter or have a cooldown (data decides).
6. **Super meter:** 0-100, gained by dealing and taking damage; `super` consumes a full meter for a fighter-specific super move. Meter persists through a stage.
7. **Knockdown:** after a launcher or heavy-hit knockback, target hits the ground, is invulnerable during getUp.
8. **Invulnerability and priority:** getUp, supers startup, and boss phase transitions can grant invulnerability frames (data flag).
9. **Facing:** entities face their target when idle/walking; locked during an attack.
10. **Telegraph rule:** for AI-controlled combatants a move's `startup` is its telegraph. Data validation enforces a minimum of 12 frames for aliens and 18 frames for bosses.

## Tests (Vitest)
- Every state transition table entry (valid and invalid).
- Frame data: hitbox active exactly on frames `[startup, startup+active)`; recovery returns control on the right frame.
- A move hits a target only once; two overlapping hitboxes resolve deterministically.
- Combo scaling values and floor; juggle ends when hitstun decays.
- Hit-stop freezes both sides and resumes with no frame drift.
- Buffered `special` during recovery triggers on the first actionable frame.
- Meter gain/spend bounds (never below 0 or above 100).

## Acceptance
- Playtest scene with a training dummy: all normals, a 3-hit chain into launcher, specials, super.
- A frame-data table is generated into `docs/frame-data.md` from the move data.

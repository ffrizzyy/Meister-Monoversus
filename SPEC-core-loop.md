# Spec: core-loop

**Module id:** `core-loop` | **Depends on:** none | **Parent:** SPEC.md

## Objective
The deterministic foundation: a fixed 60 Hz simulation, an action-based input layer with buffering, and the scene flow. Every other module builds on this, so it must be rock solid and fully unit-testable without a browser.

## Requirements
1. **Fixed timestep.** Accumulator-based loop stepping the simulation at exactly 1/60 s. Render positions snap to whole pixels (interpolation between steps is optional and off by default, to keep pixel art crisp); logic never reads wall-clock time. Clamp to max 5 steps per rendered frame to avoid the spiral of death.
2. **Frame counter.** A global integer `frame` advances once per simulation step; all gameplay timing (cooldowns, hit-stop, buffers) is in frames.
3. **Seeded RNG.** A small deterministic PRNG (e.g. mulberry32) injected into systems. No `Math.random()` in game logic.
4. **Actions, not keys.** Logical actions: `left, right, jump, crouch, light, heavy, special, shoot, super, pause`. Keyboard bindings are data, keyed by `playerIndex` (P1 and P2 maps exist from the start; P2 unused in v1).
5. **Input snapshot per step:** `{held, pressed, released}` sets per player, sampled once at the start of each simulation step.
6. **Input buffer.** Presses are remembered for 6 frames and consumed by the first state that can use them. Directional modifier for specials (neutral / forward / down) is resolved at consume time.
7. **Scene flow.** Boot → Title → CharSelect → StageSelect → Stage → Results → Shop → StageSelect, plus Ending after stage 12, as a small state machine with explicit transitions. There is no game-over scene: death shows a retry overlay inside the Stage scene (checkpoints, unlimited retries).
8. **Resolution.** Internal 384x216; integer physical-pixel scaling when available scale is ≥2×, otherwise largest fractional fit; `pixelArt: true`, smoothing off.
9. **Generic object pool.** `Pool<T>` with fixed capacity, `acquire()` / `release()`, no allocation after creation. It lives in `core` so that `roster` (projectiles), `enemies` (aliens) and `presentation` (effects) can share it without circular dependencies.
10. **Default keyboard bindings (P1):** A/D move, Space jump, Shift crouch, J light, K heavy, L special, U shoot, I super, Esc pause. P2 map (arrows + numpad) exists as data but is unused in v1.

## Interfaces
```ts
export type Action = "left"|"right"|"jump"|"crouch"|"light"|"heavy"|"special"|"shoot"|"super"|"pause";
export interface InputSnapshot { held: ReadonlySet<Action>; pressed: ReadonlySet<Action>; released: ReadonlySet<Action>; }
export interface Clock { frame: number; step(): void; }
export interface InputBuffer { push(a: Action, frame: number): void; consume(a: Action, frame: number): boolean; }
export interface Rng { next(): number; int(min: number, max: number): number; }
export interface Pool<T> { acquire(): T | null; release(t: T): void; readonly active: number; readonly capacity: number; }
```

## Tests (Vitest)
- Accumulator produces the same number of steps for the same total time regardless of how deltas are chunked (16.6 ms vs 33.3 ms vs 8 ms).
- Clamp: a 1-second stall yields at most 5 steps.
- Buffer: press at frame N is consumable through N+6 and not at N+7; consuming removes it.
- Same seed produces the same RNG sequence.
- Pool: acquire/release round trip, exhaustion returns `null` (never throws), no growth beyond capacity.
- Scene flow rejects invalid transitions.

## Acceptance
- A debug scene shows the frame counter and input state, stable at 60 Hz on a 60 Hz and a 144 Hz display.
- `npm test` passes; core code has no Phaser imports (adapters only in `src/core/phaser/`).

# Spec: enemies

**Module id:** `enemies` | **Depends on:** `core-loop`, `combat` | **Parent:** SPEC.md

## Objective
Alien swarms that stay at 60 FPS with hundreds on screen: lightweight AI, pooling, cheap collision and a data-driven wave spawner.

## Alien types (reskinned per environment via data)
| id | Role | Notes |
|---|---|---|
| `drone` | Fast swarmer | Low HP, arrives in numbers |
| `brute` | Tank | High HP, slow telegraphed swing |
| `spitter` | Ranged | Fires arcing projectile, keeps distance |
| `leaper` | Gap closer | Jumps onto the player |
| `exploder` | Suicide | Area damage on death/contact |
| `elite` | Mini-boss | Shield phase, spawns in later stages |

## Requirements
1. **Pooling:** fixed pools built on the generic `Pool<T>` in `core` (aliens 400, projectiles 300, effects 200). No allocations in the hot path.
2. **AI:** aliens are `LiteCombatant`s (see `SPEC-combat.md`). A minimal behavior set (chase, attack, retreat, special) running on the flat plane; each alien reads the player position and spaced "slot offsets" so they do not stack on one pixel.
3. **Telegraphs:** every alien attack has at least 12 frames of startup before the hitbox becomes active.
4. **Collision:** 1D x-bucket spatial grid (flat plane) for alien-vs-alien separation and hit queries; off-screen aliens beyond a margin run a cheaper update.
5. **Wave spawner:** data tables `{ trigger: "start"|"clear"|{x}|{time}, type, count, side: "left"|"right"|"both", spacing, delay }`. A stage's wave list is consumed in order; each wave ends when its count is dead.
6. **Drops:** cash (always), health (rare), weapon pickups (rare); drop tables in data. Pickups are spawned here; their effects are handled in `progression`.
7. **Scaling:** per stage multipliers for HP and damage defined in `campaign` data.
8. **Stress scene:** spawns N aliens and shows frame time and active counts.

## Tests (Vitest)
- Pool exhaustion behaves deterministically (spawns are deferred or refused, never crashes).
- Wave table consumption order and completion detection.
- Slot spacing never places two aliens on the same x within 4 px.
- Drop tables with a fixed seed produce expected drops.
- Telegraph minimum enforced by data validation.

## Acceptance
- Stress scene holds 60 FPS with 300 active aliens on a mid-range laptop (measure and record in `docs/perf.md`).
- All six types playable in a test stage (drone and brute by M1, leaper and spitter by M2, exploder and elite by M3).

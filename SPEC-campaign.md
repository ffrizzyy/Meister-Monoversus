# Spec: campaign

**Module id:** `campaign` | **Depends on:** `progression`, `bosses` | **Parent:** SPEC.md

## Objective
12 stages in 4 environments (3 each), each ending in a boss (the stage 12 boss is the final boss), followed by an ending. All stage content is data.

## Structure
| Stages | Environment | Palette/mood | Enemy emphasis |
|---|---|---|---|
| 1-3 | City | Dusk streets, neon | Drones, brutes |
| 4-6 | Jungle | Dense greens | Leapers, spitters |
| 7-9 | Alien hive | Organic, red-purple | Exploders, elites |
| 10-12 | Mothership | Cold metal, light | All types, final boss at 12 |

## Stage definition
```ts
export interface StageDef {
  id: number; name: string; environment: "city"|"jungle"|"hive"|"mothership";
  layers: string[];            // parallax background keys
  length: number;              // scroll width in px
  waves: string;               // wave table id
  checkpoints: number[];       // wave indices
  boss: string;                // boss id
  multipliers: { hp: number; damage: number; cash: number };
  music: string;
}
```

## Requirements
1. Stage select: linear unlock; shows cleared stages and the next unlock.
2. Difficulty ramp: `hp` and `damage` multipliers rise gradually (data), with a gentle curve for stages 1-3.
3. Stage flow: intro card, waves, boss, results (cash, bonus), shop, next stage.
4. Final ending screen after stage 12.
5. Camera follows the player horizontally within the stage length; `{x}` wave triggers lock the camera until the wave is cleared, then release it. Boss arenas lock the camera (see `SPEC-bosses.md`).
6. Environment backgrounds are parallax layer sets; reused with palette shifts across stages of the same environment.
7. Data validation script runs in tests and in `npm run validate`.

## Tests (Vitest)
- Every stage references an existing wave table, boss and music key; ids are 1..12 with no gaps.
- Multipliers are monotonic non-decreasing.
- Unlock progression: clearing stage N unlocks N+1 and, at 3/6/9/12, the matching fighter.

## Acceptance
- All 12 stages load and run to completion with any fighter (can be tested with a debug "skip to boss" flag).

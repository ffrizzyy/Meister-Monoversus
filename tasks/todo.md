# Task List: Meister Monoversus

Format: `- [ ] ID: description` with Acceptance, Verify, Files. Each task is one focused session and touches about 5 files or fewer. M1 is detailed; M2 and M3 are expanded when M1 closes.

## M0: Setup
- [ ] **T0.1 Scaffold project**
  - Acceptance: Vite + TypeScript (strict) + Phaser 3 + Vitest + ESLint; blank scene renders at 384x216 using integer physical-pixel scaling at ≥2× and fractional fit below 2×.
  - Verify: `npm run dev`, `npm run build`, `npm test`, `npx tsc --noEmit` all pass.
  - Files: `package.json`, `tsconfig.json`, `vite.config.ts`, `src/main.ts`, `src/core/phaser/boot.ts`
- [ ] **T0.2 CI and deploy**
  - Acceptance: CI runs typecheck, lint, tests and `npm run validate`; build deploys to GitHub Pages (Vite `base` configured).
  - Verify: push triggers green CI; the Pages URL loads the blank scene.
  - Files: `.github/workflows/ci.yml`, `vite.config.ts`, `README.md`

## M1: Vertical slice
### core-loop
- [ ] **T1.1 Fixed-timestep loop + clock + RNG**
  - Acceptance: accumulator, 5-step clamp, frame counter, seeded PRNG.
  - Verify: unit tests per `SPEC-core-loop.md` (chunked deltas, clamp, seed).
  - Files: `src/core/loop.ts`, `src/core/rng.ts`, `tests/core/loop.test.ts`, `tests/core/rng.test.ts`
- [ ] **T1.2 Input actions, snapshots and buffer**
  - Acceptance: keyboard bindings per player index, per-step snapshots, 6-frame buffer.
  - Verify: buffer edge tests (N+6 yes, N+7 no); debug scene shows live input.
  - Files: `src/core/input.ts`, `src/core/phaser/keyboard.ts`, `src/data/bindings.ts`, `tests/core/input.test.ts`
- [ ] **T1.3 Scene flow state machine**
  - Acceptance: Boot, Title, CharSelect, StageSelect, Stage, Results, Shop, Ending transitions; invalid ones rejected; death shows a retry overlay, not a scene.
  - Verify: transition tests; navigate scenes with keyboard.
  - Files: `src/core/sceneFlow.ts`, `src/core/phaser/scenes.ts`, `tests/core/sceneFlow.test.ts`
- [ ] **T1.3b Generic object pool**
  - Acceptance: `Pool<T>` with fixed capacity, acquire/release, no allocation after creation.
  - Verify: pool tests (round trip, exhaustion returns null, no growth).
  - Files: `src/core/pool.ts`, `tests/core/pool.test.ts`
### combat
- [ ] **T1.4 Combatant + state machine**
  - Acceptance: states and transitions per spec; gravity, walk, jump, crouch.
  - Verify: transition table tests; training-dummy scene lets you move.
  - Files: `src/combat/combatant.ts`, `src/combat/states.ts`, `tests/combat/states.test.ts`
- [ ] **T1.5 Moves, hitboxes, hit resolution, hit-stop**
  - Acceptance: frame data driven attacks; once-per-move hits; hit-stop both sides.
  - Verify: frame-data and hit-once tests; dummy takes damage.
  - Files: `src/combat/moves.ts`, `src/combat/hit.ts`, `src/data/moves/`, `tests/combat/hit.test.ts`
- [ ] **T1.6 Combos, launcher, damage scaling, knockdown**
  - Acceptance: light chain, cancel on hit, launcher and juggle, scaling floor.
  - Verify: combo tests; dummy juggle works.
  - Files: `src/combat/combo.ts`, `tests/combat/combo.test.ts`
- [ ] **T1.7 One-button specials + super meter**
  - Acceptance: neutral/forward/down specials, meter gain/spend, super.
  - Verify: buffered-special and meter bounds tests.
  - Files: `src/combat/specials.ts`, `src/combat/meter.ts`, `tests/combat/specials.test.ts`
- [ ] **T1.8 Frame-data doc generator**
  - Acceptance: `docs/frame-data.md` generated from data.
  - Verify: `npm run docs:frames` output matches data.
  - Files: `scripts/frame-data.ts`, `docs/frame-data.md`
### roster
- [ ] **T1.9 FighterDef schema + validator + 2 fighters (brawler, gunner)**
  - Acceptance: both fighters data-defined with melee, specials, super, weapon; schema validation.
  - Verify: validation tests; both spawn and attack in the test stage.
  - Files: `src/roster/schema.ts`, `src/data/fighters/brawler.ts`, `src/data/fighters/gunner.ts`, `tests/roster/schema.test.ts`
- [ ] **T1.10 Weapon system (ammo, regen, projectiles)**
  - Acceptance: `shoot` fires, ammo spends/regens, spread vs rapid patterns.
  - Verify: fire-rate and ammo tests; gunner and brawler weapons feel distinct.
  - Files: `src/roster/weapon.ts`, `src/data/weapons.ts`, `tests/roster/weapon.test.ts` (uses `core/pool.ts`)
- [ ] **T1.11 Character select scene**
  - Acceptance: grid with portrait, stats, weapon; keyboard selectable.
  - Verify: manual; unlock flags respected.
  - Files: `src/ui/charSelect.ts`, `src/roster/unlock.ts`, `tests/roster/unlock.test.ts`
### enemies
- [ ] **T1.12 LiteCombatant + alien pools + bucket grid + stress scene**
  - Acceptance: `LiteCombatant` sharing move data and hit resolution with `Combatant`; pools for aliens/projectiles/effects on `core/pool.ts`; 1D bucket spatial grid; stress scene with frame-time readout.
  - Verify: lite-combatant and grid tests; 300 aliens at 60 FPS recorded in `docs/perf.md`.
  - Files: `src/combat/lite.ts`, `src/enemies/grid.ts`, `src/scenes/stress.ts`, `tests/combat/lite.test.ts`, `tests/enemies/grid.test.ts`, `docs/perf.md`
- [ ] **T1.13 Drone + brute AI**
  - Acceptance: drone and brute as `LiteCombatant`s; chase/attack with 12-frame telegraph, slot spacing, death and drops.
  - Verify: spacing and telegraph tests; both types playable.
  - Files: `src/enemies/ai.ts`, `src/data/enemies/drone.ts`, `src/data/enemies/brute.ts`, `tests/enemies/ai.test.ts`
- [ ] **T1.14 Wave spawner**
  - Acceptance: wave tables with triggers, sides, spacing; clear detection.
  - Verify: order and completion tests.
  - Files: `src/enemies/spawner.ts`, `src/data/waves/stage1.ts`, `tests/enemies/spawner.test.ts`
### progression
- [ ] **T1.15 Wallet, drops, checkpoints**
  - Acceptance: cash drops; checkpoint at start and between waves; retry restores and discards later cash.
  - Verify: checkpoint restore tests.
  - Files: `src/progression/wallet.ts`, `src/progression/checkpoint.ts`, `tests/progression/checkpoint.test.ts`
- [ ] **T1.16 Save/load + migration**
  - Acceptance: `mm_save` with versioning, corruption fallback, in-memory fallback.
  - Verify: round-trip, corrupted JSON and unknown version tests.
  - Files: `src/progression/save.ts`, `tests/progression/save.test.ts`
- [ ] **T1.17 Upgrade shop**
  - Acceptance: 5-tier upgrades per fighter with cost curve; shop scene.
  - Verify: cost curve and purchase tests; upgrade persists after reload.
  - Files: `src/progression/shop.ts`, `src/data/upgrades.ts`, `src/ui/shop.ts`, `tests/progression/shop.test.ts`
### bosses and campaign (slice)
- [ ] **T1.18 Boss framework + arena lock + phases**
  - Acceptance: AI controller on Combatant, 3 phases, invulnerability on transition, arena lock/release.
  - Verify: phase threshold and seeded-sequence tests.
  - Files: `src/bosses/controller.ts`, `src/bosses/phases.ts`, `src/bosses/arena.ts`, `tests/bosses/phases.test.ts`
- [ ] **T1.19 Rusher + zoner bosses (data) with telegraph validation**
  - Acceptance: two bosses from templates; validator enforces the 18-frame boss and 12-frame alien telegraph minimums; rusher is the stage 1 boss, zoner is playable in a boss test scene.
  - Verify: data validation tests; both fights playable.
  - Files: `src/data/bosses/rusher.ts`, `src/data/bosses/zoner.ts`, `src/scenes/bossTest.ts`, `tests/bosses/data.test.ts`
- [ ] **T1.20 Stage 1 + stage flow + results**
  - Acceptance: stage def, city background, waves, boss, results, shop, back to stage select.
  - Verify: full run of stage 1 with both fighters; data validation passes.
  - Files: `src/campaign/stage.ts`, `src/data/stages/stage1.ts`, `src/scenes/stage.ts`, `tests/campaign/stage.test.ts`
### presentation (slice)
- [ ] **T1.21 HUD + hit juice (shake, flash, sfx hooks)**
  - Acceptance: HP, meter, ammo, cash, boss bar; shake and flash on hit; placeholder sfx.
  - Verify: manual playtest checklist for feel; settings for shake persist.
  - Files: `src/ui/hud.ts`, `src/presentation/juice.ts`, `src/audio/manager.ts`, `tests/audio/manager.test.ts`
- [ ] **T1.22 M1 playtest, tuning, release**
  - Acceptance: playtest checklist complete; perf reading recorded; `ASSETS.md` complete; release deployed.
  - Verify: tagged release `v0.1` loads from the static URL.
  - Files: `docs/playtest.md`, `ASSETS.md`, `docs/balance.md`

## M2 (expand after M1)
Fighters 3-4 (speedster, tank; the four starters are then complete), stages 2-6 with the jungle environment, leaper and spitter types, five more bosses (grappler, summoner, plus variants; 6 total), stage select and unlock logic exercised with fixtures, procedural sprite expansion.

## M3 (expand after M2)
Fighters 5-8 (martial, marksman, engineer, pyro; unlocking at stages 3, 6, 9, 12 with retroactive progress), stages 7-12 with hive and mothership, exploder and elite types, the stage 12 boss as the 4-phase final boss, ending screen, full audio pass, accessibility pass, final balance and performance pass.

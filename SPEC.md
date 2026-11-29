# Spec: Meister Monoversus

**Status:** Approved (overall spec and capability map). Remaining design decisions delegated and recorded below. Module specs: `SPEC-<module-id>.md`.

A browser-playable 2D beat-'em-up that mixes Alien Shooter's swarms, loot and upgrade shop with Street Fighter's frame-based combat, special moves and boss duels.

## Objective

**What:** A side-view brawler where your chosen fighter clears alien-infested stages, fights duel-style bosses, and spends cash on upgrades between stages.

**Who:** Solo dev project, shareable as a link. Players are casual-to-fighting-game fans on desktop browsers.

**Scope for v1: full campaign.** 12 stages across 4 environments (city, jungle, alien hive, mothership), each stage ending in a boss, with a selectable roster of 8 fighters. Single-player. Local 2-player versus comes after v1 and must not be blocked by architecture choices (see Boundaries).

**Success looks like:**
- Combat feels responsive: punch/kick, combos, one-button specials, hit-stop.
- Failure is forgiving: checkpoints with unlimited retries (no lives or continues).
- Hundreds of aliens on screen without frame drops.
- A complete run from stage 1 to the final boss with any fighter in the roster, with a shop and persistent upgrades.
- Each fighter plays differently: a distinct mix of melee moves and guns.
- Loads and runs from a static URL.

## Assumptions
1. Stack: Phaser 3 + TypeScript (strict) + Vite, with Vitest and ESLint, on Node 20+ LTS. Game data lives in typed TypeScript modules (no JSON data files, no Tiled maps). Deployment: static build to GitHub Pages via GitHub Actions (an itch.io export is optional later).
2. Desktop browsers first, keyboard controls; gamepad later. Specials are one-button (no motion inputs), so the input layer is simple but must still support input buffering.
3. Movement: a flat 2D plane (left/right, jump, crouch) during waves, and a locked duel arena for boss fights. No depth lanes.
4. Art: retro 16-bit pixel art from mixed free sprite packs; some style differences are accepted (license must allow commercial/redistributable use; track each in `ASSETS.md`). Eight fighters and 4 environments from free packs is the biggest risk; see Risks in `tasks/plan.md`.
5. Full campaign = **12 stages in 4 environments (3 stages each: city, jungle, alien hive, mothership), each stage ending in a boss. The stage 12 boss is the final boss (4 phases), so there are 12 bosses in total.** More than 12 stages or 4 environments requires approval.
6. Save data in `localStorage` (including checkpoints and per-fighter upgrades); no backend, accounts or leaderboards in v1.
7. Fixed 60 Hz logic timestep, independent of render rate.
8. Internal resolution 384x216, integer-scaled, nearest-neighbor.

## Capability Map

| Module id | Responsibility | Depends on |
|---|---|---|
| `core-loop` | Fixed timestep, input handling + buffering, scene flow | n/a |
| `combat` | Fighter state machine, hitboxes/hurtboxes, combos, one-button specials, super meter, hit-stop | core-loop |
| `roster` | Fighter definitions (8), character select, per-fighter melee/gun loadouts and ranged weapons | core-loop, combat |
| `enemies` | Alien types, swarm AI, object pooling, wave spawner | core-loop, combat |
| `progression` | Cash drops, upgrade shop (per-fighter upgrades), weapon pickups, save/load | enemies, roster |
| `bosses` | Boss AI with phases, duel-style fights | combat, enemies |
| `campaign` | 12 stage definitions, 4 environments, checkpoints, stage flow, final boss, ending | progression, bosses |
| `presentation` | HUD, audio, screen shake, menus, polish | all |

Build order: `core-loop` → `combat` → `roster`, `enemies` → `progression`, `bosses` → `campaign` → `presentation`

Each module gets its own `SPEC-<module-id>.md` after this map is approved. The map is the index.

**Delivery strategy for a full campaign:** build a vertical slice first (2 fighters, stage 1 with its boss, the shop and saves, fully playable), then add the other fighters and stages as data on top of it. Stages should be data-driven (wave tables, enemy mixes, boss ids), not hard-coded scenes.

## Commands

```
Install:   npm install
Dev:       npm run dev
Build:     npm run build
Preview:   npm run preview
Test:      npm test
Validate:  npm run validate      # data validation (stages, bosses, fighters, waves)
Frame doc: npm run docs:frames   # generates docs/frame-data.md
Coverage:  npm test -- --coverage
Lint:      npm run lint -- --fix
Typecheck: npx tsc --noEmit
```

## Project Structure

```
src/
  main.ts               → Phaser game bootstrap
  core/                 → fixed-timestep loop, input + buffer, scene flow, RNG, generic object pool (core-loop)
  core/phaser/          → thin Phaser adapters (keyboard, scenes, boot)
  combat/               → Combatant and LiteCombatant, states, moves, hit resolution, specials, meter (combat)
  roster/               → fighter schema, weapons, unlock logic (roster)
  enemies/              → alien AI, spatial grid, spawner (enemies)
  progression/          → wallet, checkpoints, save, shop (progression)
  bosses/               → boss controller, phases, arena (bosses)
  campaign/             → stage and environment logic (campaign)
  scenes/               → Phaser scenes: stage, stress test, boss test
  ui/                   → HUD, menus, character select, shop screen (presentation, roster, progression)
  presentation/         → juice: shake, flash, particles (presentation)
  audio/                → sound manager (presentation)
  data/                 → typed TS data: moves/, fighters/, enemies/, bosses/, waves/, stages/, upgrades.ts, bindings.ts
public/assets/          → sprites, audio, backgrounds (credit in ASSETS.md)
tests/                  → unit tests mirroring src/
scripts/                → docs:frames, validate
docs/                   → frame-data.md, balance.md, perf.md, playtest.md
SPEC.md, SPEC-*.md      → specs
ASSETS.md               → asset sources and licenses
```

## Code Style

Logic is kept separate from Phaser rendering so it can be unit tested without a browser. Data-driven moves instead of hard-coded attacks.

```ts
// combat/moves.ts  (canonical definition lives in SPEC-combat.md)
export interface Move {
  id: string;
  startup: number; active: number; recovery: number;   // frames
  damage: number; hitstun: number; knockback: { x: number; y: number };
  hitstop: number; meterGain: number;
  hitboxes: { from: number; to: number; x: number; y: number; w: number; h: number }[];
}

export const lightPunch: Move = {
  id: "light-punch",
  startup: 4, active: 3, recovery: 8,
  damage: 6, hitstun: 12, knockback: { x: 2, y: 0 },
  hitstop: 5, meterGain: 4,
  hitboxes: [{ from: 4, to: 6, x: 20, y: -40, w: 36, h: 24 }],
};
```

Conventions: TypeScript strict mode, `camelCase` for values, `PascalCase` for types/classes, `kebab-case` file names, time measured in frames (not milliseconds) inside game logic, no magic numbers outside `data/`.

## Testing Strategy

- **Framework:** Vitest for logic; manual playtests for game feel.
- **Unit tests** (`tests/`): state machine transitions, frame data (startup/active/recovery), hitbox overlap, input buffer and special-move detection, wave spawner output, shop purchase/affordability, save/load round trip.
- **Performance check:** a stress scene spawning N aliens with a frame-time readout; target below.
- **Manual playtest checklist** per module, recorded in `docs/`.
- **Coverage:** aim for 80%+ on `combat`, `core`, `progression`, and 70%+ on `roster`, `enemies`, `bosses`, `campaign` logic; rendering code excluded. Data validation (`npm run validate`) runs in CI.

## Boundaries

- **Always:** run typecheck and tests before committing; keep logic on the fixed 60 Hz step; use object pools for bullets, aliens and effects; credit every asset in `ASSETS.md`; keep moves, enemies and stages in data files.
- **Ask first:** adding fighters, stages or environments beyond the agreed 8 / 12 / 4, adding dependencies, switching engine or build tooling, changing the save format, changing frame-data conventions, adding backend features.
- **Never:** commit assets with unclear licenses; tie game logic to render frame rate; hard-code single-player assumptions into input or fighter code (keep a `playerIndex` so 2-player versus stays possible); delete failing tests without approval.

## Success Criteria

- Logic runs at a fixed 60 Hz; simulation results do not change with display refresh rate.
- 300+ active aliens on screen holds 60 FPS on a mid-range laptop (to be validated in the stress scene).
- Input buffer accepts inputs within a ~6-frame window; one-button specials trigger reliably in tests, including when buffered during recovery.
- Checkpoints save and restore stage progress; retrying after death is instant and unlimited.
- All stages and the final boss are playable start to finish with each of the 8 fighters; upgrades persist across stages and page reloads.
- Every fighter has a distinct moveset and weapon mix, defined in data files rather than code.
- Production build under 25 MB total and loads in under 5 seconds on broadband.
- Works in current Chrome, Firefox, Safari and Edge on desktop.

## Decisions (delegated, approved)

1. **Art feasibility:** the vertical slice ships with 2 fighters. Fighters and stages are data, so the roster grows as sprite packs are found. Mixed packs get a palette-normalization pass (see `SPEC-presentation.md`).
2. **Delivery milestones (order of delivery, not scope cuts; the target stays 8 fighters and 12 stages):**
   - **M1 Vertical slice:** 2 fighters (brawler, gunner), stage 1 with the rusher boss (the zoner boss is built and playable in a boss test scene), shop, saves.
   - **M2 Half campaign:** the 4 starting fighters, stages 1-6 (city and jungle), 6 bosses in total.
   - **M3 Full campaign:** all 8 fighters, 12 stages (12 bosses, the last is the final boss), ending, polish.
3. **Fighter archetypes:** brawler, gunner, speedster, tank, martial artist, marksman, engineer, pyro (see `SPEC-roster.md`; names are placeholders).
4. **Other defaults chosen:** no blocking in v1; brawler, gunner, speedster and tank are unlocked at start, and martial, marksman, engineer and pyro unlock on clearing stages 3, 6, 9 and 12 (unlock logic ships in M1 and is tested with fixtures; the four unlockable fighters ship in M3 and saved progress applies retroactively); cash earned after the last checkpoint is lost on death; internal resolution 384x216.

## Spec Index

| Module | File |
|---|---|
| core-loop | `SPEC-core-loop.md` |
| combat | `SPEC-combat.md` |
| roster | `SPEC-roster.md` |
| enemies | `SPEC-enemies.md` |
| progression | `SPEC-progression.md` |
| bosses | `SPEC-bosses.md` |
| campaign | `SPEC-campaign.md` |
| presentation | `SPEC-presentation.md` |
| Plan and tasks | `tasks/plan.md`, `tasks/todo.md` |

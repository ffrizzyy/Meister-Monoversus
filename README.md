# Meister Monoversus

A static, browser-playable pixel-art beat-’em-up built with Phaser 3, strict TypeScript, and Vite. Fight through 12 stages across four environments with eight distinct fighters, 12 phased bosses, persistent upgrades, checkpoints, and unlimited retries.

## Play

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The game runs at an internal 384×216 resolution. It uses an integer physical-pixel scale when the available scale is at least 2×; otherwise it uses the largest fractional fit, with `image-rendering: pixelated`.

### Controls

| Action | Player 1 |
|---|---|
| Move | A / D |
| Jump | Space |
| Crouch / down special modifier | Shift |
| Light attack / combo | J |
| Heavy attack | K |
| Special | L |
| Shoot weapon | U |
| Super | I |
| Pause | Escape or P |
| Retry from pause/death | R or Enter |
| Quit from pause/death | Q |
| Use healing item | H |

Menus use arrow keys and Enter, with Escape to go back. Pointer selection is also supported.

### Modes and progression

- **Campaign:** three waves per stage, checkpoints between waves, a boss arena, results, shop, and the final ending.
- **Stage Select:** replay cleared stages or resume a saved checkpoint.
- **Training:** replenishable high-health drones with reduced damage.
- **Boss Test:** fight the final boss directly.
- **Stress Test:** 350 active aliens with live frame-time, FPS, and active-count readouts.
- **Settings:** master/music/SFX volume, screen shake, damage numbers, and mute.

Progress is stored in `localStorage` under `mm_save`. Cash earned after a checkpoint is discarded when retrying that checkpoint.

## Development

```bash
npm run typecheck
npm run lint
npm run validate
npm test
npm run build
npm run docs:frames
```

- `npm run validate` checks roster, weapon, enemy, wave, stage, boss, telegraph, and progression data.
- `npm run docs:frames` regenerates [docs/frame-data.md](docs/frame-data.md) from the combat data.
- `npm run build` type-checks and writes a deployable static bundle to `dist/`.
- `npm test` runs the deterministic simulation tests with Vitest.

## Architecture

Simulation code is independent of Phaser and advances on a fixed 60 Hz accumulator with a five-step stall clamp. Seeded RNG, action-based input snapshots, a six-frame input buffer, explicit combat state machines, and fixed-capacity pools keep gameplay deterministic and allocation-light.

Phaser scenes adapt simulation state to rendering, input, audio, menus, and HUD. Content is data-driven under `src/data/`, including fighters, moves, weapons, enemies, bosses, waves, stages, and upgrades. Gameplay textures and audio are generated procedurally; the official PNG logo and bundled Pixelify Sans font are static assets. See [ASSETS.md](ASSETS.md).

## Documentation

- [Frame data](docs/frame-data.md)
- [Balance reference](docs/balance.md)
- [Performance notes](docs/perf.md)
- [Playtest checklist](docs/playtest.md)
- [Specification](SPEC.md)
- [Implementation plan](tasks/plan.md)

## Deployment

Vite uses relative asset paths for static hosting. GitHub Actions runs type checking, linting, data validation, tests, and production builds. The Pages workflow publishes `dist/` from the `main` branch when GitHub Pages is enabled for the repository.

Repository: https://github.com/ffrizzyy/Meister-Monoversus

# Implementation Plan: Meister Monoversus

Source of truth: `SPEC.md` and `SPEC-<module>.md`. Stack: Phaser 3 + TypeScript (strict) + Vite + Vitest + ESLint; deployed to GitHub Pages.

## Strategy
Build vertical slices, not layers. Each milestone ends with something playable in the browser. Logic stays free of Phaser imports so it is unit tested; Phaser code is a thin adapter.

## Milestones
| Milestone | Contents | Exit criteria |
|---|---|---|
| **M0 Setup** | Repo, tooling, CI, GitHub Pages deploy | `npm run dev/build/test` work; empty scene deploys to a static URL |
| **M1 Vertical slice** | core-loop, combat, 2 fighters (brawler, gunner), drones + brutes, wave spawner, stage 1 with rusher boss, zoner boss in a test scene, shop, saves, minimal HUD | A player can pick 1 of 2 fighters, clear stage 1 with its boss, buy an upgrade, reload and keep it |
| **M2 Half campaign** | 4 starting fighters, stages 1-6, jungle environment, leapers/spitters, 5 more bosses (6 total), stage select and unlock logic | Stages 1-6 playable end to end with all 4 fighters |
| **M3 Full campaign** | all 8 fighters (adds the 4 unlockables), stages 7-12, hive + mothership, exploders/elites, stage 12 final boss, ending, full polish | Whole game playable start to finish; perf and playtest targets met |

## Dependency order
`core-loop` (including the shared `Pool<T>`) → `combat` → `roster` and `enemies` (parallel) → `progression` and `bosses` (parallel) → `campaign` → `presentation` (grows throughout, final pass in M3).

## Risks and mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Free sprite packs do not cover 8 fighters in a consistent style | High | Data-driven roster; slice with 2; palette normalization; placeholders allowed |
| Swarm performance in browser | High | Pools, bucket grid, stress scene from the start (T-enemies-1) |
| Combat feel needs tuning | Medium | Frame data in data files; training dummy scene; playtest checklist each milestone |
| Scope (12 stages, 8 fighters) | High | Milestone cut lines; content is data, so more content does not mean more code |
| Asset licensing | Medium | `ASSETS.md` entry required for every asset |
| Browser audio autoplay | Low | Resume audio context on first input |

## Verification checkpoints
- End of each task: typecheck, lint and tests pass.
- End of each milestone: manual playtest against `docs/playtest.md`, perf reading in `docs/perf.md`, tagged release deployed.

## Parallel vs sequential
- Sequential: core-loop before everything; combat before roster/enemies.
- Parallel: roster data and enemy AI; progression and bosses.
- Content tasks (fighters, stages, bosses) can run in parallel once their systems exist.

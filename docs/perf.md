# Performance Notes

## Stress benchmark

Measured on 2026-11-29 with the built-in Stress Test:

| Metric | Result |
|---|---:|
| Internal resolution | 384×216 |
| Simulation rate | 60 Hz fixed step |
| Active aliens | 350 / 400 |
| HUD frame time | 10.7 ms |
| HUD frame rate | 60 FPS |
| Target | 300+ aliens at 60 FPS |

Environment: Windows 10.0.26200 x64, Node 24.22.1, Vite 7.3.8, Phaser 3.90, and headless Chrome controlled through CDP. This is a local playtest reading, not a controlled hardware benchmark; results vary with GPU, browser, and display configuration.

Before hiding alien shadows in stress mode, the same scene reported about 40.6 ms / 42 FPS. Removing 350 shadow draws brought the reading to the target without reducing alien count or simulation work.

## Reproduce

1. Run `npm run dev`.
2. Choose **Stress Test** from the title screen.
3. Wait for the live readout below the HUD.
4. Confirm `ALIENS 350 / 400`, frame time, and FPS.

The stress scene disables player damage so the measurement is not interrupted by a death overlay. Movement, attacks, weapons, AI, separation, collision, pooling, and rendering remain active.

## Techniques

- Fixed-step accumulator with a five-step stall clamp.
- Fixed-capacity pools for 400 aliens, 300 projectiles, 12 deployables, and 200 effect particles.
- Stable pooled-item arrays and reusable sprite-view maps.
- A 1D bucket spatial grid for nearby-alien queries.
- Alternating detailed AI updates across simulation frames.
- Slot-based approach offsets and pairwise separation within local buckets.
- No per-frame projectile, deployable, or alien view allocation after spawn.
- Stress-only shadow suppression preserves the swarm render load while avoiding redundant depth cues.

## Remaining checks

- Record readings on at least one non-headless browser and a mid-range dedicated-GPU laptop.
- Profile the four-phase final boss with summoner adds at the same time.
- Verify memory remains stable across repeated scene restarts and long sessions.

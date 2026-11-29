# Spec: presentation

**Module id:** `presentation` | **Depends on:** all modules | **Parent:** SPEC.md

## Objective
Make it feel good: HUD, menus, audio, juice and the pixel-art pipeline.

## Requirements
1. **HUD:** player HP, super meter, ammo, cash; boss bar; wave counter; fighter portrait.
2. **Menus:** title, character select, stage select, shop, pause, settings (master/music/sfx volume, screen shake on/off, key bindings shown), retry overlay (shown on death), results, ending.
3. **Audio:** manager with SFX pooling and music tracks; resume on first user input (browser autoplay policy); volume stored in the save.
4. **Juice:** hit-stop (from `combat`), screen shake (scaled by setting), hit flash, pooled particles, short slow-mo on boss kills. Damage numbers optional and toggleable.
5. **Pixel pipeline:** 384x216 base; nearest-neighbor rendering with `roundPixels`; integer physical-pixel display scaling at 2x or above and half-step scaling below 2x, including DPR-change handling; runtime-generated pixel textures with consistent anchor points; UI glyphs derive from one 32 px / 8× master source, are deterministically downsampled and cached per character and size, and use a two-game-pixel grid for positions, advances, line heights, and texture dimensions so repeated letters retain identical silhouettes and sampling phase.
6. **Performance budget:** draw calls and particle count capped; effects pool size from `enemies` spec.
7. **Accessibility basics:** reduced-shake option, readable font size, colorblind-safe HUD colors for health/meter.
8. **Assets log:** every sprite/audio file recorded with source and license in `ASSETS.md`.

## Tests
- Unit: settings persistence and clamping, audio manager state (muted/unmuted, volume bounds).
- Manual playtest checklist in `docs/playtest.md`: feel of hits, readability of telegraphs, menu navigation by keyboard only.

## Acceptance
- A first-time player can start, pick a fighter, clear stage 1 and buy an upgrade without instructions.
- All settings persist across reloads.

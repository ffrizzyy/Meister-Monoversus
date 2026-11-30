# Spec: presentation

**Module id:** `presentation` | **Depends on:** all modules | **Parent:** SPEC.md

## Objective
Make it feel good: HUD, menus, audio, juice and the pixel-art pipeline.

## Requirements
1. **HUD:** player HP, super meter, ammo, cash; boss bar; wave counter; fighter portrait.
2. **Menus:** title, character select, stage select, shop, pause, settings (master/music/sfx volume, screen shake on/off, key bindings shown), retry overlay (shown on death), results, ending.
3. **Audio:** manager with SFX pooling and music tracks; resume on first user input (browser autoplay policy); volume stored in the save.
4. **Juice:** hit-stop (from `combat`), screen shake (scaled by setting), hit flash, pooled particles, short slow-mo on boss kills. Damage numbers optional and toggleable.
5. **Pixel pipeline:** 384x216 logical layout rendered to a 768x432 backing canvas through a 2x origin-zero camera; nearest-neighbor rendering with `roundPixels`; integer physical-pixel display scaling at 2x or above and half-step scaling below 2x, including DPR-change handling; pixelated CSS resampling only at integer multiples of the 2x render scale and automatic resampling at fractional scales; runtime-generated pixel textures with consistent anchor points; logical-coordinate camera follow and bounds so fixed HUD elements remain aligned; UI text uses bundled Pixelify Sans through Phaser Text at 8x texture resolution so glyphs retain their real font shapes and stay crisp when the canvas is scaled.
6. **Performance budget:** draw calls and particle count capped; effects pool size from `enemies` spec.
7. **Accessibility basics:** reduced-shake option, readable font size, colorblind-safe HUD colors for health/meter.
8. **Assets log:** every sprite/audio file recorded with source and license in `ASSETS.md`.

## Tests
- Unit: settings persistence and clamping, audio manager state (muted/unmuted, volume bounds).
- Manual playtest checklist in `docs/playtest.md`: feel of hits, readability of telegraphs, menu navigation by keyboard only.

## Acceptance
- A first-time player can start, pick a fighter, clear stage 1 and buy an upgrade without instructions.
- All settings persist across reloads.

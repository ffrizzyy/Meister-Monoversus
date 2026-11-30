# Assets

Meister Monoversus uses procedurally generated gameplay visuals and audio. The static build also bundles Pixelify Sans 400 and PNG/ICO branding assets, with no external art, font, or audio downloads.

## Visual assets

| Asset | Source | License / notes |
|---|---|---|
| Fighter sprites and portraits | Generated at runtime in `src/presentation/sprites.ts` from fighter palettes | Original project-generated pixel art |
| Enemy and boss sprites | Generated at runtime from enemy/boss colors and scale | Original project-generated pixel art |
| City, jungle, hive, and mothership layers | Generated at runtime as pixel textures | Original project-generated pixel art |
| HUD panels, bars, particles, damage numbers, and beams | Phaser primitives and generated textures | Original project-generated presentation |
| Official champion logo and mask | `public/branding/champion-primary.png` and `public/branding/hive-mask.png` | User-supplied branding |
| Favicon | `public/branding/favicon.ico`, referenced by `index.html` | Bundled icon |
| Bundled app icon | `public/branding/app-icon-green-512.png` | Bundled icon |

No third-party sprite packs, photographs, textures, or downloaded illustrations are included.

## Audio

| Asset | Source | License / notes |
|---|---|---|
| Sound effects | Synthesized with Web Audio oscillators in `src/audio/manager.ts` | Original project-generated audio |
| Music | Sequenced Web Audio tones in `src/audio/manager.ts` | Original project-generated audio |

Audio starts only after a browser gesture. Volume, mute, and audio preferences are stored in the save data.

## Fonts and runtime

- All UI labels use bundled Pixelify Sans 400 through `src/ui/fontText.ts`. Phaser Text renders the font through the browser Canvas API at 8× texture resolution, preserving the font's native glyph shapes instead of drawing letters manually. The 384×216 logical layout renders to a 768×432 backing canvas with a 2× origin-zero camera. CSS display scaling snaps to integer physical-pixel ratios at 2× or above and half-step ratios below 2×, with device-pixel-ratio changes observed. `image-rendering: pixelated` is used only when the physical display scale is an integer multiple of the 2× render scale; fractional scales use automatic resampling so text and pixel art stay crisp across displays.
- Phaser is consumed as an npm dependency and is not copied into this asset inventory.

## Regeneration

Gameplay textures regenerate at scene creation. Bundled font and branding files are static and require no regeneration.

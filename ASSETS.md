# Assets

Meister Monoversus uses procedurally generated assets so the static build has no external art, font, or audio downloads.

## Visual assets

| Asset | Source | License / notes |
|---|---|---|
| Fighter sprites and portraits | Generated at runtime in `src/presentation/sprites.ts` from fighter palettes | Original project-generated pixel art |
| Enemy and boss sprites | Generated at runtime from enemy/boss colors and scale | Original project-generated pixel art |
| City, jungle, hive, and mothership layers | Generated at runtime as pixel textures | Original project-generated pixel art |
| HUD panels, bars, particles, damage numbers, and beams | Phaser primitives and generated textures | Original project-generated presentation |
| Favicon | Inline SVG in `index.html` | Original project-generated icon |

No third-party sprite packs, photographs, textures, or downloaded illustrations are included.

## Audio

| Asset | Source | License / notes |
|---|---|---|
| Sound effects | Synthesized with Web Audio oscillators in `src/audio/manager.ts` | Original project-generated audio |
| Music | Sequenced Web Audio tones in `src/audio/manager.ts` | Original project-generated audio |

Audio starts only after a browser gesture. Volume, mute, and audio preferences are stored in the save data.

## Fonts and runtime

- UI text uses the browser’s monospace font stack; no font files are bundled.
- Phaser is consumed as an npm dependency and is not copied into this asset inventory.

## Regeneration

Textures are regenerated automatically when a scene creates its presentation objects. There are no binary source assets to rebuild or replace.

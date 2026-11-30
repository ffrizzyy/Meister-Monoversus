# Playtest Checklist

- Date: 2026-11-30
- Build: local Vite development server
- Browser: headless Chrome through CDP, plus DOM/runtime inspection
- Result: automated checks and browser UI smoke tests passed; a complete manual campaign playthrough remains to be recorded.

## Automated checks

- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `npm run validate`
- [x] `npm test` — 22 files, 62 tests
- [x] `npm run build`
- [x] `npm run docs:frames`

## Menus and persistence

- [x] Boot reaches the title screen without JavaScript exceptions.
- [x] Campaign opens character select.
- [x] Character select shows eight fighters, four initially unlocked.
- [x] Fighter confirmation opens stage select and persists the selection.
- [x] Stage select shows 12 stages with linear locks.
- [x] Starting stage 1 creates a checkpoint in `mm_save`.
- [x] Reloading restores save data and settings.
- [x] Settings adjust and persist master volume, including pointer clicks from 0%.
- [x] Pointer targets and coordinate mapping verified at fractional and integer scales; keyboard navigation remains fully supported.
- [x] Full text audit passed: 10 static scene states and 757 dynamic UI states covering 20,108 rendered text objects, including locked/unlocked fighters and stages, checkpoint states, settings, every shop fighter/tier/upgrade combination, HUD extremes, all 12 bosses and boss-phase states, pause/death, results for every stage, and ending records for every fighter. Every visible text object uses Pixelify Sans at 8× texture resolution, stays within the 384×216 canvas, and has no text-to-text overlap; canvas scaling remains on the expected integer/half-step physical-pixel grid at every tested viewport and DPR.
- [x] Title typography visually reviewed at 1536×864; viewport/DPR checks passed at 738×337 / 1.25, 800×450 / 1.5, 1152×648 / 1, and 320×180 / 1.

## Combat and stage flow

- [x] Stage 1 renders HUD, player, waves, and procedural city layers.
- [x] Movement and light/heavy attacks produce hits and combo counts.
- [x] Stage 1 reaches wave 3 after pooled enemy IDs are reused; the HUD shows `WAVE 3/3` and the checkpoint announcement.
- [x] Held movement continues at reduced speed during grounded attacks while attack facing stays locked.
- [x] Jumping with a held direction preserves horizontal movement, including when an air attack starts immediately.
- [x] Space jumps, Shift crouches, and Shift + Special selects the down special.
- [x] Weapon fire consumes ammo and creates projectiles.
- [x] Enemy attacks can damage and kill the player.
- [x] Death overlay appears and Enter retries the checkpoint.
- [x] Retry restores HP, position, wave, cash, and ammo.
- [x] Escape pauses; Escape/P resumes; R restarts; Q quits.
- [x] Boss arena and boss HP bar render in Boss Test.
- [ ] Neutral, forward, and down specials verified separately for all eight fighters.
- [ ] Super meter fill, spend, invulnerability, and animation verified in a live match.
- [ ] Jump, crouch, launcher, juggle, and get-up invulnerability verified in a live match.
- [ ] Weapon patterns for burst, arc, piercing, deploy, and beam verified in a live match.
- [ ] Health, cash, and weapon-boost pickups verified in a live match.
- [ ] Healing item purchase and H-key use verified in campaign.
- [ ] Wave checkpoint rollback of post-checkpoint cash verified in a live run.
- [ ] Stage clear, results, shop purchase, reload persistence, and next-stage unlock verified end to end.
- [ ] All 12 stages and all 12 bosses cleared.
- [ ] Final boss phases at 100%, 66%, 33%, and 15% verified.
- [x] Ending screen and campaign record verified after the stage 12 `finishStage()` flow.

## Alternate modes

- [x] Training spawns replenishable high-HP, low-damage drones.
- [x] Boss Test starts directly with Monoversus Core and locks the arena.
- [x] Stress Test keeps 350 aliens active and shows live count/frame time.
- [x] Stress Test measured approximately 6.9 ms frame time with 350 aliens at 768×432; the fixed-step simulation remained at 60 Hz.
- [x] No JavaScript exceptions during menu, campaign, training, boss, or stress smoke tests.

## Issues found and fixed

- Reused Web Audio oscillators threw `InvalidStateError`; SFX now create one-shot oscillators while gain voices are pooled.
- Stress aliens spawned outside the initial camera view; the player and swarm now share the stage center.
- Stress mode lacked the required active-count and frame-time readout.
- Stress-mode alien shadows caused a render bottleneck; suppressing them restored approximately 60 FPS.
- Pause quit labeling was incorrect; Q now returns to the appropriate menu.
- HUD controls listed shoot and super on the wrong keys.
- UI lettering previously used a hand-built glyph rasterizer, which produced inconsistent strokes and fragile small-size punctuation; UI text now uses Phaser Text with bundled Pixelify Sans at 8× texture resolution, preserving real font glyph shapes and avoiding custom glyph drawing.
- Missing favicon produced a console 404; the bundled `branding/favicon.ico` now removes it.
- Stage 10 boss HP and reward dipped below stage 9; Void Warden now follows the monotonic curve.
- Manual canvas resizing left Phaser's cached pointer bounds stale; scale changes now refresh the input transform.
- A 0% volume fill had no valid hit area; slider tracks now use explicit full-width rectangles.
- Resuming pause left its overlay orphaned; the panel reference is now cleared only after destruction.
- Training and Boss Test cash pickups could overwrite the campaign wallet; only campaign runs now write pickup cash to the save.
- Boss HP bars used hard-coded thirds; phase ticks now follow each boss definition, including the final boss's 66%, 33%, and 15% thresholds.
- Higher-resolution camera zoom displaced fixed HUD elements and misread stage bounds; the camera now uses an origin-zero logical transform with explicit deadzone, lerp, and clamping.
- Pause and death overlays rendered in the wrong pointer coordinates after camera movement; each overlay child now has an explicit fixed scroll factor for both rendering and input.
- Pooled alien IDs are reused between waves, so permanent ID-based kill tracking skipped later deaths and prevented wave 3; death bookkeeping now resets per spawn.
- Attacks rooted held movement and jumps discarded directional momentum; grounded attacks now drift at reduced speed and airborne movement remains controllable.

## Follow-up manual pass

- [ ] Complete stage 1 with each of the four starters.
- [ ] Buy each upgrade at least once and confirm its gameplay effect.
- [ ] Clear stages 3, 6, 9, and 12 to verify retroactive fighter unlocks.
- [ ] Play a full run through results, shop, and ending.
- [ ] Test corrupted and unavailable `localStorage` fallbacks in-browser.
- [ ] Repeat stress and scene restarts while watching memory and console output.
- [x] Validate snapped integer/half-step physical scaling and pixelated rendering at small, standard, large, fractional-DPR, and DPR-change viewport sizes.

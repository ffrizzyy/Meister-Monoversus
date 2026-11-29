# Spec: progression

**Module id:** `progression` | **Depends on:** `enemies`, `roster` | **Parent:** SPEC.md

## Objective
Cash, the between-stage upgrade shop, weapon pickups and save/load, including **checkpoints with unlimited retries**.

## Requirements
1. **Wallet:** cash from drops and stage-clear bonuses. Cash collected after the last checkpoint is lost on death (prevents retry farming); the stage-clear bonus is fixed.
2. **Shop** (between stages): per-fighter upgrades with 5 tiers each:
   - Max HP, melee damage, special power, meter gain, weapon damage, weapon ammo/regen.
   - Cost curve: `cost(tier) = base * 1.5^tier`, rounded; bases in data.
   - Consumables: heal item for the next stage.
3. **Weapon pickups:** effects (temporary weapon swaps or boosts) defined in data and applied here; they are spawned by the drop tables in `enemies`; expire after N seconds or on death.
4. **Save data:** `localStorage` key `mm_save`, JSON with `version`, per-fighter upgrades, unlocked fighters, cleared stages, settings. Wrapped in try/catch; if storage is unavailable the game still runs (in-memory).
5. **Migration:** `migrate(save)` upgrades older versions; unknown versions fall back to a fresh save without crashing.
6. **Checkpoints:** saved at stage start and between waves: stage id, wave index, HP, meter, ammo, cash at that point. Checkpoints are persisted in the save, so a page reload resumes at the last checkpoint. Retry restores it instantly; retries are unlimited.
7. **Reset:** settings menu can wipe the save with a confirmation.

## Tests (Vitest)
- Cost curve values for all tiers; cannot buy with insufficient cash; cannot exceed tier 5.
- Save/load round trip; corrupted JSON and unknown version fall back safely.
- Checkpoint restore returns exact snapshot; cash since checkpoint is discarded.
- Unlock rules (stages 3/6/9/12) applied from cleared-stage data.

## Acceptance
- Play stage 1, buy an upgrade, reload the page: the upgrade persists. Die mid-stage: restart at the last checkpoint in under 1 second.

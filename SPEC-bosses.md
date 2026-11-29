# Spec: bosses

**Module id:** `bosses` | **Depends on:** `combat`, `enemies` | **Parent:** SPEC.md

## Objective
Duel-style boss fights in a locked arena, using the same combat engine as the player, driven by data-defined AI templates. 12 bosses (one per stage; the stage 12 boss is the final boss), without writing 12 bespoke AIs.

## Requirements
1. **Arena lock:** when the boss triggers, the camera and bounds lock; stage aliens stop spawning (except boss-summoned adds).
2. **Boss = Combatant + AI controller.** Bosses use the combat state machine and move data, plus a larger HP pool and a visible boss bar.
3. **AI templates:** `rusher`, `zoner`, `grappler`, `summoner`. Each template picks from weighted attack lists by distance band (close/mid/far) with a reaction delay.
4. **Phases:** three phases at 100%, 66% and 33% HP. Each phase changes the weighted attack lists and can add adds or a new move. Transitions grant brief invulnerability and a presentation hook.
5. **Fairness:** every boss attack has at least 18 frames of telegraph; no unavoidable damage (validated in tests via data checks).
6. **Rewards:** guaranteed cash and a drop; defeating a boss clears the stage and triggers the results screen.
7. **Final boss:** the stage 12 boss, a longer 4-phase fight using the same system.

## Tests (Vitest)
- Phase transitions at the exact HP thresholds; invulnerability window respected.
- Seeded RNG yields reproducible attack sequences.
- Data validation: every attack meets minimum telegraph; every boss references existing moves and a template.
- Arena lock and release events fire in order.

## Acceptance
- In M1 the rusher is the stage 1 boss and the zoner is playable in a boss test scene; adding a boss is data only.

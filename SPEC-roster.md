# Spec: roster

**Module id:** `roster` | **Depends on:** `core-loop`, `combat` | **Parent:** SPEC.md

## Objective
Eight playable fighters, each with a distinct melee set, three specials, a super, and a **different mix of melee and gun play**, all defined as data. Plus character select.

## Fighter definition
```ts
export interface FighterDef {
  id: string; name: string; archetype: string;
  stats: { hp: number; walkSpeed: number; jumpVelocity: number; weight: number };
  moves: { light: string[]; heavy: string; air: string[]; launcher: string };
  specials: { neutral: string; forward: string; down: string };
  superMove: string;
  weapon: WeaponDef;           // the fighter's signature gun
  sprites: string;             // atlas key; portrait key
  unlock: { stage: number } | "start";
}
export interface WeaponDef {
  id: string; fireRate: number;        // frames between shots
  damage: number; speed: number; range: number;
  ammoMax: number; ammoRegen: number;  // ammo per second (regenerates; pickups boost)
  pattern: "single"|"burst"|"spread"|"arc"|"beam"|"deploy";
  pierce?: boolean;                    // projectile passes through enemies
}
```

## The eight fighters (names are placeholders)
| id | Archetype | Melee | Gun | Identity |
|---|---|---|---|---|
| `brawler` | Balanced bruiser | Strong | Short-range shotgun (spread) | Best learning character |
| `gunner` | Ranged specialist | Weak | Dual pistols, high fire rate | Keep distance, kite swarms |
| `speedster` | Rushdown | Fast, low damage | SMG (burst) | Low HP, high mobility |
| `tank` | Heavy | Slow, huge damage | Grenade launcher (arc) | Crowd control, high HP |
| `martial` | Combo artist | Best combos, long chains | Minimal (short energy bolt, single) | Skill ceiling |
| `marksman` | Sniper | Weak | Rifle (single, `pierce`) | High damage, slow fire |
| `engineer` | Deployer | Medium | Deployable turrets/mines (deploy) | Area control |
| `pyro` | Close-mid zoner | Medium | Flamethrower (beam) | Sustained damage |

Unlock: `brawler`, `gunner`, `speedster`, `tank` at start; `martial` at stage 3; `marksman` at stage 6; `engineer` at stage 9; `pyro` at stage 12.

## Requirements
1. Fighters are added by data only; no fighter-specific code in `combat`.
2. `shoot` fires the fighter's weapon through a projectile pool built on the generic `Pool<T>` in `core` (capacity 300, shared with alien projectiles).
3. Ammo regenerates; no hard scarcity. Weapon pickups temporarily swap or upgrade the weapon.
4. Character select: grid of 8 with portrait, stats bars and weapon name. Brawler, gunner, speedster and tank are unlocked at start; martial unlocks on clearing stage 3, marksman stage 6, engineer stage 9 and pyro stage 12 (data driven via `unlock`). Unlock logic ships in M1 and is tested with fixtures; the four unlockable fighters ship in M3, and saved progress applies retroactively.
5. `playerIndex` is carried through fighter creation so a second human can be added later.
6. A balance sheet in `docs/balance.md` records HP, DPS (melee and gun) per fighter.

## Tests (Vitest)
- Schema validation: every `FighterDef` references existing move ids and a weapon.
- All 8 fighters can be instantiated and run a scripted combo with no errors.
- Ammo regen and spend bounds; fire rate respected.
- Unlock logic against a saved progress object.

## Acceptance
- Select any unlocked fighter, spawn in a test stage, use melee, specials, super and gun.
- Adding a ninth fighter requires only a data file and sprites.

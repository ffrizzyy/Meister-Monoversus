# Balance Reference

This document summarizes the shipped data. Exact move timing and hitboxes are generated in [frame-data.md](frame-data.md).

## Fighters

| Fighter | HP | Walk speed | Light 1 | Heavy | Super | Weapon | Pattern |
|---|---:|---:|---:|---:|---:|---|---|
| Rex Rourke | 125 | 1.75 | 10 | 19 | 38 | Streetbreaker | Spread |
| Vera Voss | 100 | 2.35 | 5 | 10 | 26 | Twin Vipers | Single |
| Kai Kestrel | 85 | 2.70 | 4 | 8 | 24 | Hornet SMG | Burst |
| Bruno Brick | 170 | 1.30 | 13 | 28 | 48 | Siege Launcher | Arc |
| Mei Sato | 105 | 2.05 | 8 | 17 | 36 | Ki Lance | Single |
| Silas Cross | 90 | 1.85 | 4 | 9 | 25 | Longshot | Piercing single |
| Dr. Iona Volt | 120 | 1.65 | 8 | 15 | 32 | Sentry Kit | Deploy |
| Ember Vale | 115 | 1.80 | 9 | 17 | 34 | Cinder Stream | Beam |

The starters are Rex, Vera, Kai, and Bruno. Mei, Silas, Iona, and Ember unlock retroactively after clearing stages 3, 6, 9, and 12.

## Weapons

Fire rate is measured in simulation frames between shots; lower is faster.

| Weapon | Fire rate | Damage | Ammo max | Ammo/sec | Range |
|---|---:|---:|---:|---:|---:|
| Streetbreaker | 20 | 7 × 4 pellets | 6 | 1.1 | 115 |
| Twin Vipers | 8 | 5 | 26 | 4.2 | 180 |
| Hornet SMG | 5 | 3 × 3 burst | 40 | 6.5 | 135 |
| Siege Launcher | 34 | 20 | 5 | 0.75 | 155 |
| Ki Lance | 15 | 9 | 14 | 2.1 | 165 |
| Longshot | 30 | 26, piercing | 8 | 1.1 | 280 |
| Sentry Kit | 48 | 6 per sentry shot | 3 | 0.35 | 130 |
| Cinder Stream | 3 | 2 beam tick | 100 | 13 | 72 |

## Enemies

| Enemy | HP | Speed | Attack startup | Behavior |
|---|---:|---:|---:|---|
| Skitter Drone | 30 | 0.95 | 12 | Chase |
| Iron Brute | 105 | 0.48 | 18 | Heavy chase |
| Acid Spitter | 48 | 0.58 | 14 | Ranged projectile |
| Void Leaper | 42 | 1.15 | 14 | Lunging chase |
| Burst Sac | 34 | 1.30 | 12 | Area explosion |
| Hive Elite | 240 + 90 shield | 0.62 | 20 | Heavy chase |

All enemy attacks have at least a 12-frame telegraph. Boss attacks have at least an 18-frame telegraph.

## Campaign

Boss HP shown below includes the stage HP multiplier. Completion reward is the stage bonus plus boss reward, before cash drops.

| Stage | Name | HP mult. | Damage mult. | Cash mult. | Boss | Effective boss HP | Completion reward |
|---:|---|---:|---:|---:|---|---:|---:|
| 1 | Neon District | 1.00 | 1.00 | 1.00 | Neon Fang | 360 | 325 |
| 2 | Factory Row | 1.09 | 1.07 | 1.06 | Gutter Howler | 469 | 380 |
| 3 | Skyline Siege | 1.18 | 1.14 | 1.12 | Chrome Matron | 590 | 435 |
| 4 | Vine City | 1.27 | 1.21 | 1.18 | Vinejaw | 724 | 490 |
| 5 | Sunken Market | 1.36 | 1.28 | 1.24 | Spore Oracle | 843 | 545 |
| 6 | Canopy Spire | 1.45 | 1.35 | 1.30 | Canopy Tyrant | 1001 | 600 |
| 7 | Brood Gate | 1.54 | 1.42 | 1.36 | Hive Sentinel | 1170 | 655 |
| 8 | Royal Nest | 1.63 | 1.49 | 1.42 | Royal Jelly | 1369 | 710 |
| 9 | Hive Heart | 1.72 | 1.56 | 1.48 | Nova Brute | 1600 | 765 |
| 10 | Docking Bay | 1.81 | 1.63 | 1.54 | Void Warden | 1846 | 820 |
| 11 | Reactor Core | 1.90 | 1.70 | 1.60 | Dreadnought | 1995 | 865 |
| 12 | Monoversus Throne | 1.99 | 1.77 | 1.66 | Monoversus Core | 2985 | 1320 |

Every stage has three waves. Standard bosses use phase thresholds at 100%, 66%, and 33%; Monoversus Core adds a fourth phase at 15%.

## Upgrades

Each fighter has independent upgrade ranks. The maximum rank is 5, and the cost for the next rank is `round(baseCost × 1.5^currentRank)`.

| Upgrade | Base cost | Effect per rank | Maximum effect |
|---|---:|---|---:|
| Max HP | 120 | +15 HP | +75 HP |
| Melee Damage | 140 | +8% | +40% |
| Special Power | 160 | +10% special/super damage | +50% |
| Meter Gain | 110 | +12% | +60% |
| Weapon Damage | 150 | +10% | +50% |
| Ammo Regen | 90 | +18% | +90% |

Healing items cost 80 cash and restore 60 HP when used with H.

## Tuning principles

- Faster fighters trade HP and per-hit damage for mobility and weapon tempo.
- Heavy fighters invest in health, damage, and slower crowd-control weapons.
- Combo scaling bottoms out at 40% damage to prevent infinite launcher loops from trivializing elites.
- Stage multipliers rise monotonically; boss HP and rewards are validated against the previous stage.
- Checkpoints preserve HP, meter, ammo, cash, position, stage, and wave, but discard cash earned afterward on retry.
- The stress scene disables player damage and alien shadows so its frame-time reading measures simulation and swarm rendering rather than survival difficulty.

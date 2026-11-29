import type { WeaponDef } from "../roster/schema";

export const WEAPONS: readonly WeaponDef[] = [
  { id: "brawler-shotgun", name: "Streetbreaker", fireRate: 20, damage: 7, speed: 5.5, range: 115, ammoMax: 6, ammoRegen: 1.1, pattern: "spread", pellets: 4, color: 0xf6c85f },
  { id: "gunner-pistols", name: "Twin Vipers", fireRate: 8, damage: 5, speed: 7, range: 180, ammoMax: 26, ammoRegen: 4.2, pattern: "single", color: 0x63d7ff },
  { id: "speedster-smg", name: "Hornet SMG", fireRate: 5, damage: 3, speed: 6.5, range: 135, ammoMax: 40, ammoRegen: 6.5, pattern: "burst", pellets: 3, color: 0x9cf28b },
  { id: "tank-grenade", name: "Siege Launcher", fireRate: 34, damage: 20, speed: 4.5, range: 155, ammoMax: 5, ammoRegen: 0.75, pattern: "arc", color: 0xffa45c },
  { id: "martial-bolt", name: "Ki Lance", fireRate: 15, damage: 9, speed: 8, range: 165, ammoMax: 14, ammoRegen: 2.1, pattern: "single", color: 0xd9a7ff },
  { id: "marksman-rifle", name: "Longshot", fireRate: 30, damage: 26, speed: 12, range: 280, ammoMax: 8, ammoRegen: 1.1, pattern: "single", pierce: true, color: 0xf3f7ff },
  { id: "engineer-deploy", name: "Sentry Kit", fireRate: 48, damage: 6, speed: 0, range: 130, ammoMax: 3, ammoRegen: 0.35, pattern: "deploy", color: 0x5ce1c2 },
  { id: "pyro-flame", name: "Cinder Stream", fireRate: 3, damage: 2, speed: 0, range: 72, ammoMax: 100, ammoRegen: 13, pattern: "beam", color: 0xff704d },
];

export function weaponById(id: string): WeaponDef {
  const weapon = WEAPONS.find((candidate) => candidate.id === id);
  if (!weapon) throw new Error(`Unknown weapon: ${id}`);
  return weapon;
}

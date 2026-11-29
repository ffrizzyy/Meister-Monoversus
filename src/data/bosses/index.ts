import { createBoss } from "./factory";
import { rusher } from "./rusher";
import { zoner } from "./zoner";

export const BOSSES = [
  rusher,
  createBoss({ id: "gutter-howler", name: "Gutter Howler", title: "Scrapyard Stalker", template: "grappler", hp: 430, color: 0xe08b4f, accent: 0xffd166, reward: 210, power: 1.05 }),
  createBoss({ id: "chrome-matron", name: "Chrome Matron", title: "Neon Syndicate Boss", template: "grappler", hp: 500, color: 0x4fd1c5, accent: 0xf25f9c, reward: 240, power: 1.1 }),
  createBoss({ id: "vinejaw", name: "Vinejaw", title: "Jungle Devourer", template: "grappler", hp: 570, color: 0x78c850, accent: 0xd7ef63, reward: 270, power: 1.15 }),
  createBoss({ id: "spore-oracle", name: "Spore Oracle", title: "Keeper of the Canopy", template: "zoner", hp: 620, color: 0xb38cff, accent: 0x9be564, reward: 300, power: 1.2 }),
  createBoss({ id: "canopy-tyrant", name: "Canopy Tyrant", title: "Brood Mother", template: "summoner", hp: 690, color: 0xd66bd8, accent: 0x8bdc65, reward: 330, power: 1.25 }),
  createBoss({ id: "hive-sentinel", name: "Hive Sentinel", title: "Gatekeeper", template: "summoner", hp: 760, color: 0xe05b8d, accent: 0xffb45e, reward: 360, power: 1.3 }),
  createBoss({ id: "royal-jelly", name: "Royal Jelly", title: "Palace Guardian", template: "grappler", hp: 840, color: 0xf0c65e, accent: 0xd94f70, reward: 390, power: 1.35 }),
  createBoss({ id: "nova-brute", name: "Nova Brute", title: "Hive Warlord", template: "rusher", hp: 930, color: 0xef6a5b, accent: 0xffe16a, reward: 420, power: 1.4 }),
  zoner,
  createBoss({ id: "dreadnought", name: "Dreadnought", title: "Mothership Commander", template: "summoner", hp: 1050, color: 0x7aa7d9, accent: 0x67e8f9, reward: 470, power: 1.5 }),
  createBoss({ id: "monoversus-core", name: "Monoversus Core", title: "The Last Signature", template: "summoner", hp: 1500, color: 0xf6c85f, accent: 0xff5d73, scale: 1.9, reward: 900, power: 1.75, final: true }),
] as const;

export function bossById(id: string) {
  const boss = BOSSES.find((candidate) => candidate.id === id);
  if (!boss) throw new Error(`Unknown boss: ${id}`);
  return boss;
}

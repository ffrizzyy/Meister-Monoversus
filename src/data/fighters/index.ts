import { brawler } from "./brawler";
import { gunner } from "./gunner";
import { speedster } from "./speedster";
import { tank } from "./tank";
import { martial } from "./martial";
import { marksman } from "./marksman";
import { engineer } from "./engineer";
import { pyro } from "./pyro";
import type { FighterDef } from "../../roster/schema";

export const FIGHTERS: readonly FighterDef[] = [brawler, gunner, speedster, tank, martial, marksman, engineer, pyro];

export function fighterById(id: string): FighterDef {
  const fighter = FIGHTERS.find((candidate) => candidate.id === id);
  if (!fighter) throw new Error(`Unknown fighter: ${id}`);
  return fighter;
}

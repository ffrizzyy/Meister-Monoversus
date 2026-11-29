import { BOSSES } from "../data/bosses";
import { bossMoveById } from "./schema";

export function validateBosses(): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const boss of BOSSES) {
    if (ids.has(boss.id)) errors.push(`Duplicate boss id: ${boss.id}`);
    ids.add(boss.id);
    if (boss.hp <= 0) errors.push(`${boss.id}: invalid HP`);
    const expectedPhases = boss.final ? 4 : 3;
    if (boss.phases.length !== expectedPhases) errors.push(`${boss.id}: expected ${expectedPhases} phases`);
    if (boss.phases[0]?.threshold !== 1) errors.push(`${boss.id}: first phase must start at 100%`);
    for (let index = 1; index < boss.phases.length; index += 1) {
      if (boss.phases[index]!.threshold >= boss.phases[index - 1]!.threshold) errors.push(`${boss.id}: phase thresholds must descend`);
    }
    for (const phase of boss.phases) {
      for (const attack of phase.attacks) {
        const move = bossMoveById(boss, attack.moveId);
        if (move.startup < 18) errors.push(`${move.id}: boss telegraph below 18 frames`);
        if (attack.weight <= 0 || attack.minDistance > attack.maxDistance) errors.push(`${attack.moveId}: invalid attack weighting`);
      }
    }
  }
  if (BOSSES.length !== 12) errors.push(`Expected 12 bosses, found ${BOSSES.length}`);
  return errors;
}

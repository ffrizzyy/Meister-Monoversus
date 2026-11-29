import { ENVIRONMENTS, STAGES } from "../data/stages";
import { BOSSES } from "../data/bosses";
import { WAVE_TABLES } from "../data/waves";
import { ENEMIES } from "../data/enemies";

export function validateCampaign(): string[] {
  const errors: string[] = [];
  const stageIds = STAGES.map((stage) => stage.id);
  if (stageIds.length !== 12 || stageIds.some((id, index) => id !== index + 1)) errors.push("Stage ids must be 1..12 with no gaps");
  const waveIds = new Set(WAVE_TABLES.map((table) => table.id));
  const bossIds = new Set(BOSSES.map((boss) => boss.id));
  const enemyIds = new Set(ENEMIES.map((enemy) => enemy.id));
  const musicKeys = new Set(ENVIRONMENTS.map((environment) => environment.music));
  for (const environment of ENVIRONMENTS) {
    const count = STAGES.filter((stage) => stage.environment === environment.id).length;
    if (count !== 3) errors.push(`${environment.id}: expected 3 stages, found ${count}`);
  }
  for (let index = 0; index < STAGES.length; index += 1) {
    const stage = STAGES[index]!;
    if (!waveIds.has(stage.waves)) errors.push(`Stage ${stage.id}: unknown wave table ${stage.waves}`);
    if (!bossIds.has(stage.boss)) errors.push(`Stage ${stage.id}: unknown boss ${stage.boss}`);
    if (!musicKeys.has(stage.music)) errors.push(`Stage ${stage.id}: unknown music ${stage.music}`);
    if (stage.length <= 384) errors.push(`Stage ${stage.id}: invalid length`);
    if (index > 0) {
      const previous = STAGES[index - 1]!;
      const previousBoss = BOSSES.find((boss) => boss.id === previous.boss);
      const boss = BOSSES.find((candidate) => candidate.id === stage.boss);
      if (stage.multipliers.hp < previous.multipliers.hp || stage.multipliers.damage < previous.multipliers.damage || stage.multipliers.cash < previous.multipliers.cash) {
        errors.push(`Stage ${stage.id}: multipliers must be monotonic`);
      }
      if (previousBoss && boss && boss.hp < previousBoss.hp) errors.push(`Stage ${stage.id}: boss HP must not decrease`);
      if (previousBoss && boss && boss.reward < previousBoss.reward) errors.push(`Stage ${stage.id}: boss reward must not decrease`);
    }
  }
  for (const table of WAVE_TABLES) {
    for (const wave of table.waves) {
      if (!enemyIds.has(wave.type)) errors.push(`${table.id}: unknown enemy ${wave.type}`);
      if (wave.count <= 0 || wave.spacing < 0 || wave.delay < 0) errors.push(`${table.id}: invalid wave counts or timing`);
    }
  }
  return errors;
}

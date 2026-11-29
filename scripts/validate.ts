import { validateBosses } from "../src/bosses/validator";
import { validateCampaign } from "../src/campaign/validator";
import { BOSSES } from "../src/data/bosses";
import { ENEMIES } from "../src/data/enemies";
import { FIGHTERS } from "../src/data/fighters";
import { STAGES } from "../src/data/stages";
import { WAVE_TABLES } from "../src/data/waves";
import { WEAPONS } from "../src/data/weapons";
import { validateFighters } from "../src/roster/schema-validator";

const enemyErrors = ENEMIES.flatMap((enemy) => {
  const errors: string[] = [];
  if (enemy.attack.startup < 12) errors.push(`${enemy.attack.id}: telegraph below 12 frames`);
  if (enemy.hp <= 0 || enemy.speed <= 0 || enemy.damage <= 0) errors.push(`${enemy.id}: invalid stats`);
  if (enemy.attack.hitboxes.length === 0) errors.push(`${enemy.attack.id}: missing hitbox`);
  return errors;
});
const waveErrors = WAVE_TABLES.flatMap((table) =>
  table.waves.length === 3 ? [] : [`${table.id}: expected 3 waves`],
);
const finalBossErrors = BOSSES.filter((boss) => boss.final).length === 1
  ? []
  : ["Expected exactly one four-phase final boss"];

const groups = [
  ["fighters", validateFighters()],
  ["campaign", validateCampaign()],
  ["bosses", validateBosses()],
  ["enemies", enemyErrors],
  ["waves", waveErrors],
  ["final boss", finalBossErrors],
] as const;
const errors = groups.flatMap(([, messages]) => messages);

if (errors.length > 0) {
  process.stderr.write(`Validation failed with ${errors.length} error(s):\n${errors.map((error) => `- ${error}`).join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(
    `Validated ${FIGHTERS.length} fighters, ${WEAPONS.length} weapons, ${ENEMIES.length} enemies, ` +
    `${STAGES.length} stages, ${BOSSES.length} bosses, and ${WAVE_TABLES.length} wave tables.\n`,
  );
}

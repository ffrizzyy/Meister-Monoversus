import Phaser from "phaser";
import type { FighterDef } from "../roster/schema";
import type { StageDef } from "../data/stages";
import type { Combatant } from "../combat/combatant";
import type { WeaponState } from "../roster/weapon";
import type { BossDef } from "../bosses/schema";
import { COLORS } from "./theme";
import { bar, panel, text } from "./helpers";

export class Hud {
  private readonly health: Phaser.GameObjects.Rectangle;
  private readonly healthLabel: Phaser.GameObjects.Text;
  private readonly meter: Phaser.GameObjects.Rectangle;
  private readonly ammoText: Phaser.GameObjects.Text;
  private readonly cashText: Phaser.GameObjects.Text;
  private readonly waveText: Phaser.GameObjects.Text;
  private readonly stageText: Phaser.GameObjects.Text;
  private readonly comboText: Phaser.GameObjects.Text;
  private readonly bossPanel: Phaser.GameObjects.Container;
  private readonly bossHealth: Phaser.GameObjects.Rectangle;
  private readonly bossText: Phaser.GameObjects.Text;
  private readonly bossPhase: Phaser.GameObjects.Text;
  private readonly announcement: Phaser.GameObjects.Text;
  private announcementFrames = 0;

  constructor(scene: Phaser.Scene, fighter: FighterDef, stage: StageDef) {
    panel(scene, 7, 7, 154, 39, COLORS.panel, 0.94).setScrollFactor(0).setDepth(100);
    scene.add.image(13, 12, `${fighter.id}-idle`).setOrigin(0, 0).setScale(0.8).setScrollFactor(0).setDepth(101);
    text(scene, 47, 12, fighter.name.toUpperCase(), 7, COLORS.text).setScrollFactor(0).setDepth(101);
    this.healthLabel = text(scene, 47, 21, "", 6, COLORS.text).setScrollFactor(0).setDepth(101);
    bar(scene, 47, 30, 106, 7, COLORS.healthBack).setScrollFactor(0).setDepth(101);
    this.health = bar(scene, 47, 30, 106, 7, COLORS.health).setScrollFactor(0).setDepth(102);
    bar(scene, 47, 39, 106, 2, 0x5a4930).setScrollFactor(0).setDepth(101);
    this.meter = bar(scene, 47, 39, 106, 2, COLORS.meter).setScrollFactor(0).setDepth(102);

    panel(scene, 165, 7, 91, 39, COLORS.panel, 0.94).setScrollFactor(0).setDepth(100);
    this.ammoText = text(scene, 172, 12, "AMMO", 7, COLORS.ammo).setScrollFactor(0).setDepth(101);
    this.cashText = text(scene, 172, 23, "$0", 8, COLORS.cash).setScrollFactor(0).setDepth(101);
    this.waveText = text(scene, 172, 35, "WAVE 1/3", 6, COLORS.muted).setScrollFactor(0).setDepth(101);

    panel(scene, 260, 7, 117, 39, COLORS.panel, 0.94).setScrollFactor(0).setDepth(100);
    this.stageText = text(scene, 266, 12, `${stage.id}. ${stage.name.toUpperCase()}`, 7, COLORS.text).setScrollFactor(0).setDepth(101);
    text(scene, 266, 23, stage.environment.toUpperCase(), 6, COLORS.muted).setScrollFactor(0).setDepth(101);
    text(scene, 266, 34, "ESC PAUSE", 6, COLORS.accent).setScrollFactor(0).setDepth(101);

    this.comboText = text(scene, 376, 60, "", 12, COLORS.meter).setOrigin(1, 0).setScrollFactor(0).setDepth(110);

    this.bossPanel = scene.add.container(192, 51).setScrollFactor(0).setDepth(105).setVisible(false);
    this.bossPanel.add(scene.add.rectangle(0, 0, 216, 25, COLORS.panel, 0.95).setStrokeStyle(1, COLORS.danger, 0.8));
    this.bossText = text(scene, 0, -8, "", 7, COLORS.text).setOrigin(0.5, 0);
    this.bossPanel.add(this.bossText);
    this.bossPanel.add(bar(scene, -102, 7, 204, 4, COLORS.healthBack));
    this.bossHealth = bar(scene, -102, 7, 204, 4, COLORS.danger);
    this.bossPanel.add(this.bossHealth);
    this.bossPhase = text(scene, 102, -8, "", 6, COLORS.danger).setOrigin(1, 0);
    this.bossPanel.add(this.bossPhase);

    this.announcement = text(scene, 192, 96, "", 16, COLORS.text).setOrigin(0.5).setScrollFactor(0).setDepth(120).setVisible(false);
    text(scene, 7, 207, "A/D MOVE  SPACE JUMP  SHIFT CROUCH  J LIGHT  K HEAVY  L SPECIAL  U SHOOT  I SUPER", 6, COLORS.muted)
      .setScrollFactor(0).setDepth(105);
    text(scene, 377, 207, "60 Hz", 6, COLORS.muted).setOrigin(1, 0).setScrollFactor(0).setDepth(105);
  }

  update(player: Combatant, weapon: WeaponState, cash: number, waveIndex: number, boss: Combatant | null, bossDef: BossDef | null, phaseIndex: number): void {
    const ratio = Math.max(0, player.hp / player.maxHp);
    this.health.setSize(Math.max(0, 106 * ratio), 7).setVisible(ratio > 0);
    this.healthLabel.setText(`${Math.ceil(player.hp)}/${player.maxHp}`);
    this.meter.setSize(Math.max(0, 106 * player.meter / 100), 2);
    this.ammoText.setText(`AMMO ${String(Math.floor(weapon.ammo)).padStart(2, "0")}`);
    this.cashText.setText(`$${cash}`);
    this.waveText.setText(`WAVE ${Math.min(3, waveIndex + 1)}/3`);
    this.comboText.setText(player.comboHits >= 2 ? `${player.comboHits} HIT` : "");
    if (boss && bossDef) {
      this.bossPanel.setVisible(!boss.dead);
      this.bossText.setText(bossDef.name.toUpperCase());
      this.bossPhase.setText(`PHASE ${phaseIndex + 1}/${bossDef.phases.length}`);
      this.bossHealth.setSize(Math.max(0, 204 * boss.hp / boss.maxHp), 4);
    } else {
      this.bossPanel.setVisible(false);
    }
    if (this.announcementFrames > 0) {
      this.announcementFrames -= 1;
      if (this.announcementFrames <= 0) this.announcement.setVisible(false);
    }
  }

  announce(message: string, frames = 120): void {
    this.announcement.setText(message).setVisible(true);
    this.announcementFrames = frames;
  }
}

import Phaser from "phaser";
import type { FighterDef } from "../roster/schema";
import type { StageDef } from "../data/stages";
import type { Combatant } from "../combat/combatant";
import type { WeaponState } from "../roster/weapon";
import type { BossDef } from "../bosses/schema";
import { COLORS, TYPE } from "./theme";
import { announceStatus, setProgress } from "./accessibility";
import { meter, panel, portrait, setMeter, text, type UiText } from "./helpers";

export class Hud {
  private readonly fighterName: string;
  private readonly health: Phaser.GameObjects.Rectangle;
  private readonly healthLabel: UiText;
  private readonly meterBar: Phaser.GameObjects.Rectangle;
  private readonly meterLabel: UiText;
  private readonly ammo: Phaser.GameObjects.Rectangle;
  private readonly ammoText: UiText;
  private readonly cashText: UiText;
  private readonly waveText: UiText;
  private readonly stageText: UiText;
  private readonly comboText: UiText;
  private readonly bossPanel: Phaser.GameObjects.Container;
  private readonly bossHealth: Phaser.GameObjects.Rectangle;
  private readonly bossText: UiText;
  private readonly bossPhase: UiText;
  private bossTicks: Phaser.GameObjects.Rectangle[] = [];
  private bossTickId: string | null = null;
  private readonly announcement: UiText;
  private readonly announcementPanel: Phaser.GameObjects.Rectangle;
  private readonly announcementShadow: Phaser.GameObjects.Rectangle;
  private announcementFrames = 0;

  constructor(scene: Phaser.Scene, fighter: FighterDef, stage: StageDef) {
    this.fighterName = fighter.name;
    const playerPanel = panel(scene, 86, 30, 164, 56, COLORS.panel).setScrollFactor(0).setDepth(100);
    (playerPanel.getData("panelShadow") as Phaser.GameObjects.Rectangle).setScrollFactor(0).setDepth(99);
    portrait(scene, 22, 30, `${fighter.id}-idle`).setScrollFactor(0).setDepth(101);
    text(scene, 42, 3, fighter.name.toUpperCase(), TYPE.label, COLORS.text).setScrollFactor(0).setDepth(101);
    text(scene, 42, 18, "HP", TYPE.tiny, COLORS.muted).setScrollFactor(0).setDepth(101);
    this.healthLabel = text(scene, 160, 18, "", TYPE.tiny, COLORS.text).setOrigin(1, 0).setScrollFactor(0).setDepth(101);
    this.health = meter(scene, 42, 37, 118, 16, COLORS.alien).setScrollFactor(0).setDepth(102);
    this.health.getData("meterFrame").setScrollFactor(0).setDepth(101);
    text(scene, 42, 45, "SP", TYPE.tiny, COLORS.muted).setScrollFactor(0).setDepth(101);
    this.meterLabel = text(scene, 70, 45, "", TYPE.tiny, COLORS.arc).setOrigin(1, 0).setScrollFactor(0).setDepth(101);
    this.meterBar = meter(scene, 74, 54, 86, 8, COLORS.arc).setScrollFactor(0).setDepth(102);
    this.meterBar.getData("meterFrame").setScrollFactor(0).setDepth(101);

    const economyPanel = panel(scene, 202, 30, 64, 56, COLORS.panel).setScrollFactor(0).setDepth(100);
    (economyPanel.getData("panelShadow") as Phaser.GameObjects.Rectangle).setScrollFactor(0).setDepth(99);
    text(scene, 176, 5, "AMMO", TYPE.tiny, COLORS.gold).setScrollFactor(0).setDepth(101);
    this.ammoText = text(scene, 228, 5, "", TYPE.tiny, COLORS.gold).setOrigin(1, 0).setScrollFactor(0).setDepth(101);
    this.ammo = meter(scene, 176, 26, 52, 10, COLORS.gold).setScrollFactor(0).setDepth(102);
    this.ammo.getData("meterFrame").setScrollFactor(0).setDepth(101);
    this.cashText = text(scene, 176, 34, "$0", TYPE.body, COLORS.gold).setScrollFactor(0).setDepth(101);
    this.waveText = text(scene, 176, 47, "WAVE 1/3", TYPE.tiny, COLORS.muted).setScrollFactor(0).setDepth(101);

    const stagePanel = panel(scene, 310, 30, 144, 56, COLORS.panel).setScrollFactor(0).setDepth(100);
    (stagePanel.getData("panelShadow") as Phaser.GameObjects.Rectangle).setScrollFactor(0).setDepth(99);
    this.stageText = text(scene, 244, 4, `${stage.id}. ${stage.name}`, TYPE.label, COLORS.text).setScrollFactor(0).setDepth(101);
    if (this.stageText.width > 132) this.stageText.setText(`${stage.id}. ${stage.name.split(" ")[0]}`);
    text(scene, 244, 20, stage.environment.toUpperCase(), TYPE.tiny, COLORS.muted).setScrollFactor(0).setDepth(101);
    text(scene, 244, 33, "ESC PAUSE", TYPE.tiny, COLORS.arc).setScrollFactor(0).setDepth(101);
    text(scene, 244, 46, "60 HZ", TYPE.tiny, COLORS.dim).setScrollFactor(0).setDepth(101);

    this.comboText = text(scene, 376, 62, "", TYPE.body, COLORS.gold).setOrigin(1, 0).setScrollFactor(0).setDepth(110);

    this.bossPanel = scene.add.container(192, 78).setScrollFactor(0).setDepth(105).setVisible(false);
    const bossBackground = panel(scene, 0, 0, 240, 40, COLORS.panelDeep, 1, COLORS.impact);
    this.bossPanel.add([
      bossBackground.getData("panelShadow") as Phaser.GameObjects.Rectangle,
      bossBackground,
    ]);
    bossBackground.setStrokeStyle(2, COLORS.impact, 1);
    this.bossText = text(scene, -84, -16, "", TYPE.body, COLORS.text);
    this.bossPanel.add([
      text(scene, -112, -16, "BOSS", TYPE.tiny, COLORS.impact),
      this.bossText,
    ]);
    this.bossPhase = text(scene, 112, -16, "", TYPE.tiny, COLORS.impact).setOrigin(1, 0);
    this.bossPanel.add(this.bossPhase);
    this.bossHealth = meter(scene, -112, 8, 224, 20, COLORS.impact);
    this.bossPanel.add([
      this.bossHealth.getData("meterFrame") as Phaser.GameObjects.Rectangle,
      this.bossHealth,
    ]);

    this.announcementPanel = panel(scene, 192, 124, 320, 36, COLORS.panelDeep).setScrollFactor(0).setDepth(119).setVisible(false);
    this.announcementShadow = this.announcementPanel.getData("panelShadow") as Phaser.GameObjects.Rectangle;
    this.announcementShadow.setScrollFactor(0).setDepth(118).setVisible(false);
    this.announcementPanel.setStrokeStyle(2, COLORS.arc, 1);
    this.announcement = text(scene, 192, 124, "", TYPE.body, COLORS.text)
      .setOrigin(0.5, 0.5)
      .setWordWrapWidth(300)
      .setScrollFactor(0)
      .setDepth(120)
      .setVisible(false);

    text(scene, 8, 194, "A/D MOVE   SPACE JUMP   SHIFT CROUCH   J/K ATTACK", TYPE.tiny, COLORS.muted)
      .setScrollFactor(0)
      .setDepth(105);
    text(scene, 8, 205, "L SPECIAL   U SHOOT   I SUPER   ESC PAUSE", TYPE.tiny, COLORS.muted)
      .setScrollFactor(0)
      .setDepth(105);
  }

  private syncBossTicks(bossDef: BossDef | null): void {
    const id = bossDef?.id ?? null;
    if (id === this.bossTickId) return;
    this.bossTicks.forEach((tick) => tick.destroy());
    this.bossTicks = [];
    this.bossTickId = id;
    if (!bossDef) return;
    this.bossTicks = bossDef.phases.slice(1).map((phase) => {
      const tick = this.bossPanel.scene.add.rectangle(Math.round(-112 + 224 * phase.threshold), 8, 2, 16, COLORS.text);
      this.bossPanel.add(tick);
      return tick;
    });
  }

  update(player: Combatant, weapon: WeaponState, cash: number, waveIndex: number, boss: Combatant | null, bossDef: BossDef | null, phaseIndex: number): void {
    const ratio = Math.max(0, player.hp / player.maxHp);
    setMeter(this.health, ratio);
    this.health.setVisible(ratio > 0);
    this.healthLabel.setText(`${Math.ceil(player.hp)}/${player.maxHp}`);
    setProgress("mm-health", `${this.fighterName} HP`, player.hp, player.maxHp);
    setMeter(this.meterBar, player.meter / 100);
    this.meterLabel.setText(String(Math.round(player.meter)).padStart(3, "0"));
    setProgress("mm-super", `${this.fighterName} super meter`, player.meter, 100);
    setMeter(this.ammo, weapon.ammo / weapon.weapon.ammoMax);
    this.ammoText.setText(`${Math.floor(weapon.ammo)}/${weapon.weapon.ammoMax}`);
    setProgress("mm-ammo", `${weapon.weapon.name} ammo`, weapon.ammo, weapon.weapon.ammoMax);
    this.cashText.setText(`$${cash}`);
    this.waveText.setText(`WAVE ${Math.min(3, waveIndex + 1)}/3`);
    this.comboText.setText(player.comboHits >= 2 ? `${player.comboHits} HIT COMBO` : "");
    this.syncBossTicks(boss && bossDef ? bossDef : null);
    if (boss && bossDef) {
      this.bossPanel.setVisible(!boss.dead);
      this.bossText.setText(bossDef.name.toUpperCase());
      this.bossPhase.setText(`PHASE ${phaseIndex + 1}/${bossDef.phases.length}`);
      setMeter(this.bossHealth, boss.hp / boss.maxHp);
      setProgress("mm-boss", `${bossDef.name} HP`, boss.hp, boss.maxHp, !boss.dead);
    } else {
      this.bossPanel.setVisible(false);
      setProgress("mm-boss", "Boss HP", 0, 1, false);
    }
    if (this.announcementFrames > 0) {
      this.announcementFrames -= 1;
      if (this.announcementFrames <= 0) {
        this.announcement.setVisible(false);
        this.announcementPanel.setVisible(false);
        this.announcementShadow.setVisible(false);
      }
    }
  }

  announce(message: string, frames = 120): void {
    this.announcement.setText(message).setVisible(true);
    this.announcementPanel.setVisible(true);
    this.announcementShadow.setVisible(true);
    this.announcementFrames = frames;
    announceStatus(message);
  }
}

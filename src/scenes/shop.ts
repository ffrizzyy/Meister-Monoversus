import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { MAX_UPGRADE_TIER, UPGRADES, type UpgradeId } from "../data/upgrades";
import { stageById } from "../data/stages";
import { createGameTextures } from "../presentation/sprites";
import { purchaseHealingItem, purchaseUpgrade, upgradeCost } from "../progression/shop";
import { unlockedFighters } from "../roster/unlock";
import type { FighterDef } from "../roster/schema";
import { configureRenderCamera, header, panel, portrait, text, type UiText } from "../ui/helpers";
import { COLORS, TYPE } from "../ui/theme";

const HEALING_COST = 80;

export class ShopScene extends Phaser.Scene {
  private session!: GameSession;
  private fighters: FighterDef[] = [];
  private fighterIndex = 0;
  private selected = 0;
  private cashLabel!: UiText;
  private fighterName!: UiText;
  private fighterArchetype!: UiText;
  private portrait!: Phaser.GameObjects.Image;
  private description!: UiText;
  private healingLabel!: UiText;
  private feedback!: UiText;
  private rows: Phaser.GameObjects.Rectangle[] = [];
  private rowMarkers: Phaser.GameObjects.Rectangle[] = [];
  private names: UiText[] = [];
  private tiers: UiText[] = [];
  private costs: UiText[] = [];
  private leftArrow!: UiText;
  private rightArrow!: UiText;

  constructor() {
    super("shop");
  }

  init(): void {
    this.selected = 0;
    this.rows = [];
    this.rowMarkers = [];
    this.names = [];
    this.tiers = [];
    this.costs = [];
  }

  create(): void {
    configureRenderCamera(this);
    this.session = sessionFromRegistry(this);
    this.session.audio.unlock();
    createGameTextures(this);
    const available = unlockedFighters(this.session.store.save);
    this.fighters = available.length > 0 ? available : [FIGHTERS[0]!];
    const saved = this.fighters.findIndex((fighter) => fighter.id === this.session.store.save.selectedFighter);
    this.fighterIndex = saved >= 0 ? saved : 0;
    const selectedStage = stageById(this.session.selectedStage);
    this.session.audio.startMusic(selectedStage.music);
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.add.image(0, 0, `${selectedStage.environment}-far`).setOrigin(0);
    this.add.image(0, 0, `${selectedStage.environment}-mid`).setOrigin(0);
    panel(this, 192, 108, 384, 216, COLORS.background, 0.82);
    this.createHeader();
    this.createFighterPanel();
    this.createUpgradeList();
    this.createFooter();
    this.bindKeyboard();
    this.render();
  }

  private get fighter(): FighterDef {
    return this.fighters[this.fighterIndex]!;
  }

  private createHeader(): void {
    header(this, "UPGRADE SHOP");
    this.cashLabel = text(this, 372, 10, `CASH $${this.session.store.save.cash}`, TYPE.heading, COLORS.cash).setOrigin(1, 0);
    text(this, 372, 27, "PER-FIGHTER PERMANENT UPGRADES", TYPE.tiny, COLORS.muted).setOrigin(1, 0);
  }

  private createFighterPanel(): void {
    panel(this, 76, 112, 128, 152, COLORS.panelDeep);
    this.add.rectangle(76, 38, 128, 2, COLORS.accent);
    this.leftArrow = text(this, 22, 47, "<", TYPE.heading, COLORS.accent).setOrigin(0.5, 0);
    this.rightArrow = text(this, 130, 47, ">", TYPE.heading, COLORS.accent).setOrigin(0.5, 0);
    this.leftArrow.setInteractive({ useHandCursor: true });
    this.rightArrow.setInteractive({ useHandCursor: true });
    this.leftArrow.on("pointerdown", () => this.switchFighter(-1));
    this.rightArrow.on("pointerdown", () => this.switchFighter(1));
    this.portrait = portrait(this, 76, 72, `${this.fighter.id}-idle`, 2);
    this.fighterName = text(this, 76, 108, "", TYPE.heading, COLORS.text).setOrigin(0.5, 0);
    this.fighterArchetype = text(this, 76, 128, "", TYPE.tiny, COLORS.muted).setOrigin(0.5, 0);
    this.description = text(this, 76, 140, "", TYPE.tiny, COLORS.accent).setOrigin(0.5, 0).setWordWrapWidth(120);
    const healing = panel(this, 76, 176, 116, 24, COLORS.panelLight);
    healing.setInteractive({ useHandCursor: true });
    healing.on("pointerdown", () => this.buyHealing());
    this.healingLabel = text(this, 76, 164, "", TYPE.tiny, COLORS.health).setOrigin(0.5, 0);
    text(this, 76, 176, `H: HEAL  $${HEALING_COST}`, TYPE.tiny, COLORS.text).setOrigin(0.5, 0);
  }

  private createUpgradeList(): void {
    panel(this, 260, 101, 224, 126, COLORS.panelDeep);
    this.add.rectangle(260, 38, 224, 2, COLORS.cash);
    UPGRADES.forEach((upgrade, index) => {
      const centerY = 50 + index * 20;
      const row = panel(this, 260, centerY, 224, 18, COLORS.panel);
      row.setInteractive({ useHandCursor: true });
      row.on("pointerover", () => this.select(index));
      row.on("pointerdown", () => {
        this.select(index);
        this.buyUpgrade();
      });
      const marker = this.add.rectangle(151, centerY, 2, 14, COLORS.cash).setVisible(false);
      const name = text(this, 158, centerY - 3, upgrade.name.toUpperCase(), TYPE.tiny);
      const tier = text(this, 270, centerY - 3, "", TYPE.tiny, COLORS.muted);
      const cost = text(this, 366, centerY - 3, "", TYPE.tiny, COLORS.cash).setOrigin(1, 0);
      this.rows.push(row);
      this.rowMarkers.push(marker);
      this.names.push(name);
      this.tiers.push(tier);
      this.costs.push(cost);
    });
  }

  private createFooter(): void {
    this.feedback = text(this, 260, 174, "SELECT AN UPGRADE", TYPE.body, COLORS.accent).setOrigin(0.5, 0);
    text(this, 192, 190, "LEFT/RIGHT FIGHTER  UP/DOWN UPGRADE  ENTER BUY", TYPE.tiny, COLORS.text).setOrigin(0.5, 0);
    const back = text(this, 192, 202, "H HEAL  ESC STAGE SELECT", TYPE.tiny, COLORS.text).setOrigin(0.5, 0);
    back.setInteractive({ useHandCursor: true });
    back.on("pointerover", () => back.setColor(COLORS.accent));
    back.on("pointerout", () => back.setColor(COLORS.text));
    back.on("pointerdown", () => this.go("stage-select"));
  }

  private bindKeyboard(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat) return;
      switch (event.key) {
        case "ArrowLeft":
          this.switchFighter(-1);
          break;
        case "ArrowRight":
          this.switchFighter(1);
          break;
        case "ArrowUp":
          this.selected = (this.selected + UPGRADES.length - 1) % UPGRADES.length;
          this.session.audio.playSfx("select");
          this.render();
          break;
        case "ArrowDown":
          this.selected = (this.selected + 1) % UPGRADES.length;
          this.session.audio.playSfx("select");
          this.render();
          break;
        case "Enter":
        case " ":
          this.buyUpgrade();
          break;
        case "h":
        case "H":
          this.buyHealing();
          break;
        case "Escape":
          this.session.audio.playSfx("select");
          this.go("stage-select");
          break;
        default:
          break;
      }
    };
    keyboard.on("keydown", onKeyDown);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => keyboard.off("keydown", onKeyDown));
  }

  private switchFighter(direction: number): void {
    this.fighterIndex = (this.fighterIndex + direction + this.fighters.length) % this.fighters.length;
    this.session.store.save.selectedFighter = this.fighter.id;
    this.session.store.persist();
    this.session.audio.playSfx("select");
    this.feedback.setText(`${this.fighter.name.toUpperCase()} SELECTED`).setColor(COLORS.accent);
    this.render();
  }

  private select(index: number): void {
    if (index === this.selected) return;
    this.selected = index;
    this.session.audio.playSfx("select");
    this.render();
  }

  private buyUpgrade(): void {
    const upgrade = UPGRADES[this.selected]!;
    const result = purchaseUpgrade(this.session.store.save, this.fighter.id, upgrade.id);
    if (!result.ok) {
      const message = result.reason === "Already maxed" ? "MAXED" : result.reason === "Not enough cash" ? "NOT ENOUGH CASH" : result.reason?.toUpperCase() ?? "PURCHASE FAILED";
      this.feedback.setText(message).setColor(COLORS.danger);
      this.session.audio.playSfx("hurt");
    } else {
      this.session.store.persist();
      const tier = this.session.store.save.upgrades[this.fighter.id]?.[upgrade.id] ?? 0;
      this.feedback.setText(`${upgrade.name.toUpperCase()} TIER ${tier}`).setColor(COLORS.health);
      this.session.audio.playSfx("cash");
    }
    this.render();
  }

  private buyHealing(): void {
    if (this.session.store.save.healingItems >= 99) {
      this.feedback.setText("HEALING ITEMS MAXED").setColor(COLORS.danger);
      this.session.audio.playSfx("hurt");
    } else if (this.session.store.save.cash < HEALING_COST) {
      this.feedback.setText("NOT ENOUGH CASH").setColor(COLORS.danger);
      this.session.audio.playSfx("hurt");
    } else if (purchaseHealingItem(this.session.store.save, HEALING_COST)) {
      this.session.store.persist();
      this.feedback.setText("HEALING ITEM PURCHASED").setColor(COLORS.health);
      this.session.audio.playSfx("cash");
    }
    this.render();
  }

  private render(): void {
    const save = this.session.store.save;
    const ranks: Partial<Record<UpgradeId, number>> = save.upgrades[this.fighter.id] ?? {};
    this.cashLabel.setText(`CASH $${save.cash}`).setColor(save.cash >= HEALING_COST ? COLORS.cash : COLORS.danger);
    this.portrait.setTexture(`${this.fighter.id}-idle`);
    this.fighterName.setText(this.fighter.name.toUpperCase());
    this.fighterArchetype.setText(`${this.fighter.archetype.toUpperCase()}  ${this.fighterIndex + 1}/${this.fighters.length}`);
    const upgrade = UPGRADES[this.selected]!;
    this.description.setText(upgrade.description.toUpperCase());
    this.healingLabel.setText(`HEALING ITEMS: ${save.healingItems}`);
    this.leftArrow.setColor(this.fighters.length > 1 ? COLORS.accent : COLORS.locked);
    this.rightArrow.setColor(this.fighters.length > 1 ? COLORS.accent : COLORS.locked);
    UPGRADES.forEach((candidate, index) => {
      const tier = ranks[candidate.id] ?? 0;
      const maxed = tier >= MAX_UPGRADE_TIER;
      const cost = maxed ? 0 : upgradeCost(candidate.baseCost, tier);
      const selected = index === this.selected;
      this.rows[index]!.setFillStyle(selected ? COLORS.alien : COLORS.panel, 1)
        .setStrokeStyle(2, selected ? COLORS.void : COLORS.border, 1);
      this.rowMarkers[index]!.setVisible(selected).setFillStyle(COLORS.void, 1);
      this.names[index]!.setColor(selected ? COLORS.void : COLORS.text);
      this.tiers[index]!.setText(`TIER ${tier}/${MAX_UPGRADE_TIER}`).setColor(selected ? COLORS.void : maxed ? COLORS.alien : COLORS.muted);
      this.costs[index]!.setText(maxed ? "MAXED" : `$${cost}`).setColor(selected ? COLORS.void : maxed ? COLORS.alien : save.cash >= cost ? COLORS.gold : COLORS.impact);
    });
  }

  private go(next: SceneId): void {
    if (!this.session.flow.can(next)) return;
    this.session.flow.transition(next);
    this.scene.start(next);
  }
}

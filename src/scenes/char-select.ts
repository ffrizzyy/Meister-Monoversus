import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { createGameTextures } from "../presentation/sprites";
import { isFighterUnlocked, unlockedFighters } from "../roster/unlock";
import { configureRenderCamera, header, meter, panel, portrait, setMeter, text, type UiText } from "../ui/helpers";
import { COLORS, TYPE } from "../ui/theme";

const COLUMNS = 4;
const CARD_WIDTH = 86;
const CARD_HEIGHT = 40;

export class CharSelectScene extends Phaser.Scene {
  private session!: GameSession;
  private selected = 0;
  private unlockedCount = 0;
  private cards: Phaser.GameObjects.Rectangle[] = [];
  private portraits: Phaser.GameObjects.Image[] = [];
  private selectionBars: Phaser.GameObjects.Rectangle[] = [];
  private nameLabels: UiText[] = [];
  private lockLabels: UiText[] = [];
  private detailPortrait!: Phaser.GameObjects.Image;
  private detailName!: UiText;
  private detailArchetype!: UiText;
  private detailWeapon!: UiText;
  private detailStatus!: UiText;
  private hpFill!: Phaser.GameObjects.Rectangle;
  private speedFill!: Phaser.GameObjects.Rectangle;
  private hpValue!: UiText;
  private speedValue!: UiText;
  private rosterLabel!: UiText;

  constructor() {
    super("char-select");
  }

  init(): void {
    this.cards = [];
    this.portraits = [];
    this.selectionBars = [];
    this.nameLabels = [];
    this.lockLabels = [];
  }

  create(): void {
    configureRenderCamera(this);
    this.session = sessionFromRegistry(this);
    this.session.audio.unlock();
    this.session.audio.startMusic("title");
    createGameTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.add.image(0, 0, "city-far").setOrigin(0);
    this.add.image(0, 0, "city-mid").setOrigin(0);
    panel(this, 192, 108, 384, 216, COLORS.background, 0.78);

    const saved = FIGHTERS.findIndex((fighter) => fighter.id === this.session.store.save.selectedFighter);
    const available = unlockedFighters(this.session.store.save);
    this.unlockedCount = available.length;
    this.selected = saved >= 0 && isFighterUnlocked(FIGHTERS[saved]!, this.session.store.save)
      ? saved
      : Math.max(0, FIGHTERS.findIndex((fighter) => isFighterUnlocked(fighter, this.session.store.save)));

    header(this, "SELECT FIGHTER");
    this.rosterLabel = text(this, 372, 13, `${this.unlockedCount} / ${FIGHTERS.length} UNLOCKED`, TYPE.tiny, COLORS.muted).setOrigin(1, 0);
    this.createGrid();
    this.createDetails();
    this.bindKeyboard();
    this.renderSelection();
  }

  private createGrid(): void {
    FIGHTERS.forEach((fighter, index) => {
      const column = index % COLUMNS;
      const row = Math.floor(index / COLUMNS);
      const x = 55 + column * 94;
      const y = 54 + row * 50;
      const unlocked = isFighterUnlocked(fighter, this.session.store.save);
      const card = panel(this, x, y, CARD_WIDTH, CARD_HEIGHT, COLORS.panel);
      card.setInteractive({ useHandCursor: true });
      card.on("pointerover", () => this.select(index));
      card.on("pointerdown", () => this.choose(index));
      const portraitImage = portrait(this, x - 27, y, `${fighter.id}-idle`);
      if (!unlocked) portraitImage.setTint(COLORS.locked).setAlpha(0.4);
      const cardName = fighter.name.includes(" ") ? fighter.name.split(" ")[0]! : fighter.name;
      const name = text(this, x - 10, y - 15, cardName.toUpperCase(), TYPE.tiny, unlocked ? COLORS.text : COLORS.locked);
      const archetype = text(this, x - 10, y - 4, fighter.archetype.toUpperCase(), TYPE.tiny, COLORS.muted);
      const lockStage = fighter.unlock === "start" ? 1 : fighter.unlock.stage;
      const lock = text(this, x - 10, y + 8, unlocked ? "READY" : `LOCK S${lockStage}`, TYPE.tiny, unlocked ? COLORS.health : COLORS.danger);
      const selectionBar = this.add.rectangle(x, y - 19, 46, 2, COLORS.cash).setVisible(false);
      this.cards.push(card);
      this.portraits.push(portraitImage);
      this.selectionBars.push(selectionBar);
      this.nameLabels.push(name, archetype, lock);
    });
  }

  private createDetails(): void {
    panel(this, 192, 164, 368, 60, COLORS.panelDeep);
    this.add.rectangle(192, 134, 368, 2, COLORS.accent);
    this.detailPortrait = portrait(this, 28, 164, `${FIGHTERS[this.selected]!.id}-idle`);
    this.detailName = text(this, 52, 138, "", TYPE.heading);
    this.detailArchetype = text(this, 52, 158, "", TYPE.tiny, COLORS.accent);
    this.detailWeapon = text(this, 52, 169, "", TYPE.tiny, COLORS.muted);
    this.detailStatus = text(this, 52, 182, "", TYPE.tiny, COLORS.health);

    text(this, 206, 141, "HP", TYPE.tiny, COLORS.muted);
    this.hpFill = meter(this, 228, 151, 68, 10, COLORS.health);
    this.hpValue = text(this, 296, 141, "", TYPE.tiny);
    text(this, 206, 161, "SPEED", TYPE.tiny, COLORS.muted);
    this.speedFill = meter(this, 228, 171, 50, 10, COLORS.arc);
    this.speedValue = text(this, 296, 161, "", TYPE.tiny);
    text(this, 206, 183, "ENTER SELECT   ESC TITLE", TYPE.tiny, COLORS.text);
    text(this, 12, 202, "ARROWS MOVE   ENTER CONFIRM   ESC BACK", TYPE.tiny, COLORS.text);
  }

  private bindKeyboard(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat) return;
      switch (event.key) {
        case "ArrowLeft":
          this.move(-1);
          break;
        case "ArrowRight":
          this.move(1);
          break;
        case "ArrowUp":
          this.move(-COLUMNS);
          break;
        case "ArrowDown":
          this.move(COLUMNS);
          break;
        case "Enter":
        case " ":
          this.choose(this.selected);
          break;
        case "Escape":
          this.session.audio.playSfx("select");
          this.go("title");
          break;
        default:
          break;
      }
    };
    keyboard.on("keydown", onKeyDown);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => keyboard.off("keydown", onKeyDown));
  }

  private move(delta: number): void {
    this.selected = (this.selected + delta + FIGHTERS.length) % FIGHTERS.length;
    this.session.audio.playSfx("select");
    this.renderSelection();
  }

  private select(index: number): void {
    if (index === this.selected) return;
    this.selected = index;
    this.session.audio.playSfx("select");
    this.renderSelection();
  }

  private choose(index: number): void {
    this.selected = index;
    this.renderSelection();
    const fighter = FIGHTERS[index]!;
    if (!isFighterUnlocked(fighter, this.session.store.save)) {
      const stage = fighter.unlock === "start" ? 1 : fighter.unlock.stage;
      this.detailStatus.setText(`LOCKED: CLEAR STAGE ${stage}`).setColor(COLORS.danger);
      this.session.audio.playSfx("hurt");
      return;
    }
    this.session.store.save.selectedFighter = fighter.id;
    this.session.store.persist();
    this.session.audio.playSfx("confirm");
    this.go("stage-select");
  }

  private renderSelection(): void {
    const fighter = FIGHTERS[this.selected]!;
    const unlocked = isFighterUnlocked(fighter, this.session.store.save);
    this.cards.forEach((card, index) => {
      const selected = index === this.selected;
      const available = isFighterUnlocked(FIGHTERS[index]!, this.session.store.save);
      const highlight = selected ? (available ? COLORS.alien : COLORS.impact) : COLORS.border;
      card.setFillStyle(selected ? highlight : COLORS.panel, 1).setStrokeStyle(2, selected ? COLORS.void : COLORS.border, 1);
      this.nameLabels[index * 3]!.setColor(selected ? COLORS.void : available ? COLORS.text : COLORS.locked);
      this.nameLabels[index * 3 + 1]!.setColor(selected ? COLORS.void : COLORS.muted);
      this.nameLabels[index * 3 + 2]!.setColor(selected ? COLORS.void : available ? COLORS.alien : COLORS.impact);
      const baseY = 54 + Math.floor(index / COLUMNS) * 50;
      this.portraits[index]!.setPosition(this.portraits[index]!.x, baseY - (selected ? 2 : 0));
      this.selectionBars[index]!.setVisible(selected).setFillStyle(highlight, 1);
    });
    this.detailPortrait.setTexture(`${fighter.id}-idle`).clearTint().setAlpha(unlocked ? 1 : 0.4);
    this.detailName.setText(fighter.name.toUpperCase()).setColor(unlocked ? COLORS.text : COLORS.locked);
    this.detailArchetype.setText(fighter.archetype.toUpperCase());
    this.detailWeapon.setText(`WEAPON: ${fighter.weapon.name.toUpperCase()}`);
    if (unlocked) {
      this.detailStatus.setText("READY FOR CAMPAIGN").setColor(COLORS.health);
    } else {
      const stage = fighter.unlock === "start" ? 1 : fighter.unlock.stage;
      this.detailStatus.setText(`LOCKED: CLEAR STAGE ${stage}`).setColor(COLORS.danger);
    }
    const maxHp = Math.max(...FIGHTERS.map((candidate) => candidate.stats.hp));
    const maxSpeed = Math.max(...FIGHTERS.map((candidate) => candidate.stats.walkSpeed));
    setMeter(this.hpFill, fighter.stats.hp / maxHp);
    setMeter(this.speedFill, fighter.stats.walkSpeed / maxSpeed);
    this.hpValue.setText(String(fighter.stats.hp));
    this.speedValue.setText(fighter.stats.walkSpeed.toFixed(2));
    this.rosterLabel.setText(`${this.unlockedCount} / ${FIGHTERS.length} UNLOCKED`);
  }

  private go(next: SceneId): void {
    if (!this.session.flow.can(next)) return;
    this.session.flow.transition(next);
    this.scene.start(next);
  }
}

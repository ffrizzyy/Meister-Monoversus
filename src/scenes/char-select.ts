import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { stageById } from "../data/stages";
import { createGameTextures } from "../presentation/sprites";
import { isFighterUnlocked, unlockedFighters } from "../roster/unlock";
import { bar, panel as basePanel, setHover, text as baseText } from "../ui/helpers";
import { COLORS } from "../ui/theme";

const COLUMNS = 4;
const CARD_WIDTH = 86;
const CARD_HEIGHT = 45;

const text = baseText as (scene: Phaser.Scene, x: number, y: number, value: string, size?: number, color?: number) => Phaser.GameObjects.Text;
const panel = basePanel as (scene: Phaser.Scene, x: number, y: number, width: number, height: number, fill?: number, alpha?: number) => Phaser.GameObjects.Rectangle;

export class CharSelectScene extends Phaser.Scene {
  private session!: GameSession;
  private selected = 0;
  private unlockedCount = 0;
  private cards: Phaser.GameObjects.Rectangle[] = [];
  private portraits: Phaser.GameObjects.Image[] = [];
  private nameLabels: Phaser.GameObjects.Text[] = [];
  private lockLabels: Phaser.GameObjects.Text[] = [];
  private detailPortrait!: Phaser.GameObjects.Image;
  private detailName!: Phaser.GameObjects.Text;
  private detailArchetype!: Phaser.GameObjects.Text;
  private detailWeapon!: Phaser.GameObjects.Text;
  private detailStatus!: Phaser.GameObjects.Text;
  private hpFill!: Phaser.GameObjects.Rectangle;
  private speedFill!: Phaser.GameObjects.Rectangle;
  private hpValue!: Phaser.GameObjects.Text;
  private speedValue!: Phaser.GameObjects.Text;
  private rosterLabel!: Phaser.GameObjects.Text;

  constructor() {
    super("char-select");
  }

  create(): void {
    this.session = sessionFromRegistry(this);
    this.session.audio.unlock();
    this.session.audio.startMusic("title");
    createGameTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.add.image(0, 0, "city-far").setOrigin(0);
    this.add.image(0, 0, "city-mid").setOrigin(0);
    panel(this, 192, 108, 380, 202, COLORS.background, 0.78);

    const saved = FIGHTERS.findIndex((fighter) => fighter.id === this.session.store.save.selectedFighter);
    const available = unlockedFighters(this.session.store.save);
    this.unlockedCount = available.length;
    this.selected = saved >= 0 && isFighterUnlocked(FIGHTERS[saved]!, this.session.store.save)
      ? saved
      : Math.max(0, FIGHTERS.findIndex((fighter) => isFighterUnlocked(fighter, this.session.store.save)));

    text(this, 12, 8, "SELECT FIGHTER", 12, COLORS.cash);
    this.rosterLabel = text(this, 372, 12, `${this.unlockedCount} / ${FIGHTERS.length} UNLOCKED`, 6, COLORS.muted).setOrigin(1, 0);
    this.createGrid();
    this.createDetails();
    this.bindKeyboard();
    this.renderSelection();
  }

  private createGrid(): void {
    FIGHTERS.forEach((fighter, index) => {
      const column = index % COLUMNS;
      const row = Math.floor(index / COLUMNS);
      const x = 12 + column * 94 + CARD_WIDTH / 2;
      const y = 34 + row * 50 + CARD_HEIGHT / 2;
      const unlocked = isFighterUnlocked(fighter, this.session.store.save);
      const card = panel(this, x, y, CARD_WIDTH, CARD_HEIGHT, COLORS.panel, 0.96);
      card.setInteractive({ useHandCursor: true });
      card.on("pointerover", () => this.select(index));
      card.on("pointerdown", () => this.choose(index));
      const portrait = this.add.image(x - 27, y - 1, `${fighter.id}-idle`).setScale(0.78);
      if (!unlocked) portrait.setTint(COLORS.locked).setAlpha(0.45);
      const name = text(this, x - 8, y - 17, fighter.name.toUpperCase(), 6, unlocked ? COLORS.text : COLORS.locked);
      const archetype = text(this, x - 8, y - 6, fighter.archetype.toUpperCase(), 6, COLORS.muted);
      const lock = text(this, x - 8, y + 7, unlocked ? "READY" : `CLEAR STAGE ${fighter.unlock === "start" ? 1 : fighter.unlock.stage}`, 6, unlocked ? COLORS.health : COLORS.danger);
      this.cards.push(card);
      this.portraits.push(portrait);
      this.nameLabels.push(name, archetype, lock);
    });
  }

  private createDetails(): void {
    panel(this, 192, 163, 368, 58, COLORS.panel, 0.98);
    this.detailPortrait = this.add.image(29, 159, `${FIGHTERS[this.selected]!.id}-idle`).setScale(1.15);
    this.detailName = text(this, 58, 140, "", 9);
    this.detailArchetype = text(this, 58, 153, "", 6, COLORS.accent);
    this.detailWeapon = text(this, 58, 165, "", 6, COLORS.muted);
    this.detailStatus = text(this, 58, 178, "", 6, COLORS.health);

    text(this, 203, 140, "HP", 6, COLORS.muted);
    bar(this, 222, 145, 68, 6, COLORS.healthBack);
    this.hpFill = bar(this, 222, 145, 68, 6, COLORS.health);
    this.hpValue = text(this, 295, 140, "", 6);
    text(this, 203, 160, "SPEED", 6, COLORS.muted);
    bar(this, 240, 165, 50, 6, COLORS.healthBack);
    this.speedFill = bar(this, 240, 165, 50, 6, COLORS.meter);
    this.speedValue = text(this, 295, 160, "", 6);
    text(this, 203, 178, "ENTER SELECT   ESC TITLE", 6, COLORS.text);
    text(this, 12, 199, "ARROWS MOVE   ENTER CONFIRM   ESC BACK", 6, COLORS.text);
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
      this.detailStatus.setText(`LOCKED: CLEAR STAGE ${fighter.unlock === "start" ? 1 : fighter.unlock.stage}`).setColor("#ff5d73");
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
      card.setFillStyle(selected ? COLORS.panelLight : COLORS.panel, 0.98)
        .setStrokeStyle(1, selected ? COLORS.cash : COLORS.border, selected ? 1 : 0.65);
      setHover(this.nameLabels[index * 3]!, selected && unlocked);
      this.portraits[index]!.setScale(selected ? 0.9 : 0.78);
    });
    this.detailPortrait.setTexture(`${fighter.id}-idle`).setScale(1.15).clearTint().setAlpha(unlocked ? 1 : 0.45);
    this.detailName.setText(fighter.name.toUpperCase()).setColor(unlocked ? "#f4f1de" : "#596174");
    this.detailArchetype.setText(fighter.archetype.toUpperCase());
    this.detailWeapon.setText(`WEAPON: ${fighter.weapon.name.toUpperCase()}`);
    if (unlocked) {
      this.detailStatus.setText("READY FOR CAMPAIGN").setColor("#63e6be");
    } else {
      const stage = fighter.unlock === "start" ? 1 : fighter.unlock.stage;
      this.detailStatus.setText(`LOCKED: CLEAR STAGE ${stage} - ${stageById(stage).name.toUpperCase()}`).setColor("#ff5d73");
    }
    const maxHp = Math.max(...FIGHTERS.map((candidate) => candidate.stats.hp));
    const maxSpeed = Math.max(...FIGHTERS.map((candidate) => candidate.stats.walkSpeed));
    this.hpFill.setSize(68 * (fighter.stats.hp / maxHp), 6);
    this.speedFill.setSize(50 * (fighter.stats.walkSpeed / maxSpeed), 6);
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

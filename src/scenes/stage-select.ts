import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { STAGES, environmentById, stageById, type EnvironmentId } from "../data/stages";
import { isStageUnlocked } from "../campaign/progression";
import { createGameTextures } from "../presentation/sprites";
import { panel as basePanel, setHover, text as baseText } from "../ui/helpers";
import { COLORS } from "../ui/theme";

const COLUMNS = 4;
const CARD_WIDTH = 86;
const CARD_HEIGHT = 37;

const text = baseText as (scene: Phaser.Scene, x: number, y: number, value: string, size?: number, color?: number) => Phaser.GameObjects.Text;
const panel = basePanel as (scene: Phaser.Scene, x: number, y: number, width: number, height: number, fill?: number, alpha?: number) => Phaser.GameObjects.Rectangle;

export class StageSelectScene extends Phaser.Scene {
  private session!: GameSession;
  private selected = 0;
  private cards: Phaser.GameObjects.Rectangle[] = [];
  private nameLabels: Phaser.GameObjects.Text[] = [];
  private statusLabels: Phaser.GameObjects.Text[] = [];
  private selectedFighterName!: Phaser.GameObjects.Text;
  private selectedFighterPortrait!: Phaser.GameObjects.Image;
  private stageTitle!: Phaser.GameObjects.Text;
  private stageEnvironment!: Phaser.GameObjects.Text;
  private stageStatus!: Phaser.GameObjects.Text;
  private checkpointLabel!: Phaser.GameObjects.Text;
  private currentEnvironment: EnvironmentId = "city";
  private backgrounds: Phaser.GameObjects.Image[] = [];

  constructor() {
    super("stage-select");
  }

  create(): void {
    this.session = sessionFromRegistry(this);
    this.session.audio.unlock();
    createGameTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);
    const initial = STAGES.findIndex((stage) => stage.id === this.session.selectedStage);
    this.selected = initial >= 0 ? initial : 0;
    this.currentEnvironment = STAGES[this.selected]!.environment;
    this.session.audio.startMusic(stageById(STAGES[this.selected]!.id).music);
    this.addEnvironment();
    panel(this, 192, 108, 380, 204, COLORS.background, 0.72);
    this.createHeader();
    this.createGrid();
    this.createDetails();
    this.bindKeyboard();
    this.renderSelection();
  }

  private addEnvironment(): void {
    const environment = environmentById(this.currentEnvironment);
    this.backgrounds = [
      this.add.image(0, 0, `${environment.id}-far`).setOrigin(0).setDepth(-3),
      this.add.image(0, 0, `${environment.id}-mid`).setOrigin(0).setDepth(-2),
      this.add.image(0, 0, `${environment.id}-ground`).setOrigin(0).setDepth(-1),
    ];
  }

  private createHeader(): void {
    text(this, 12, 7, "STAGE SELECT", 12, COLORS.cash);
    const fighter = FIGHTERS.find((candidate) => candidate.id === this.session.store.save.selectedFighter) ?? FIGHTERS[0]!;
    this.selectedFighterPortrait = this.add.image(22, 28, `${fighter.id}-idle`).setScale(0.62);
    this.selectedFighterName = text(this, 42, 18, fighter.name.toUpperCase(), 7);
    text(this, 42, 29, fighter.archetype.toUpperCase(), 6, COLORS.muted);
    text(this, 372, 9, `${this.session.store.save.clearedStages.length} / 12 CLEARED`, 6, COLORS.health).setOrigin(1, 0);
  }

  private createGrid(): void {
    STAGES.forEach((stage, index) => {
      const column = index % COLUMNS;
      const row = Math.floor(index / COLUMNS);
      const x = 12 + column * 94 + CARD_WIDTH / 2;
      const y = 46 + row * 41 + CARD_HEIGHT / 2;
      const environment = environmentById(stage.environment);
      const unlocked = isStageUnlocked(this.session.store.save, stage.id);
      const cleared = this.session.store.save.clearedStages.includes(stage.id);
      const card = panel(this, x, y, CARD_WIDTH, CARD_HEIGHT, unlocked ? environment.sky : COLORS.panel, 0.96);
      card.setInteractive({ useHandCursor: true });
      card.on("pointerover", () => this.select(index));
      card.on("pointerdown", () => {
        this.select(index);
        this.startStage(false);
      });
      const name = text(this, x - 39, y - 15, stage.name.toUpperCase(), 6, unlocked ? COLORS.text : COLORS.locked);
      const envLabel = text(this, x - 39, y - 5, environment.name.toUpperCase(), 6, unlocked ? environment.fog : COLORS.locked);
      const status = text(this, x - 39, y + 6, cleared ? "CLEARED" : unlocked ? "OPEN" : `CLEAR STAGE ${stage.id - 1}`, 6, cleared ? COLORS.health : unlocked ? COLORS.meter : COLORS.danger);
      this.cards.push(card);
      this.nameLabels.push(name, envLabel);
      this.statusLabels.push(status);
    });
  }

  private createDetails(): void {
    panel(this, 192, 183, 368, 28, COLORS.panel, 0.98);
    this.stageTitle = text(this, 12, 172, "", 7);
    this.stageEnvironment = text(this, 12, 182, "", 6, COLORS.muted);
    this.stageStatus = text(this, 372, 172, "", 6, COLORS.health).setOrigin(1, 0);
    this.checkpointLabel = text(this, 372, 182, "", 6, COLORS.accent).setOrigin(1, 0);
    text(this, 192, 201, "ARROWS MOVE  ENTER START  R RESUME  C FIGHTER  ESC TITLE", 6, COLORS.text).setOrigin(0.5, 0);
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
          this.startStage(false);
          break;
        case "r":
        case "R":
          this.startStage(true);
          break;
        case "c":
        case "C":
          this.session.audio.playSfx("select");
          this.go("char-select");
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
    this.selected = (this.selected + delta + STAGES.length) % STAGES.length;
    this.session.audio.playSfx("select");
    this.renderSelection();
  }

  private select(index: number): void {
    if (index === this.selected) return;
    this.selected = index;
    this.session.audio.playSfx("select");
    this.renderSelection();
  }

  private startStage(resume: boolean): void {
    const stage = STAGES[this.selected]!;
    if (!isStageUnlocked(this.session.store.save, stage.id)) {
      this.stageStatus.setText(`LOCKED: CLEAR STAGE ${stage.id - 1}`).setColor("#ff5d73");
      this.session.audio.playSfx("hurt");
      return;
    }
    if (resume && this.session.store.save.checkpoint?.stageId !== stage.id) {
      this.stageStatus.setText("NO CHECKPOINT FOR THIS STAGE").setColor("#ff5d73");
      this.session.audio.playSfx("hurt");
      return;
    }
    this.session.selectedStage = stage.id;
    this.session.audio.playSfx("confirm");
    this.go("stage", { stageId: stage.id, fighterId: this.session.store.save.selectedFighter, resume });
  }

  private renderSelection(): void {
    const stage = STAGES[this.selected]!;
    const environment = environmentById(stage.environment);
    const unlocked = isStageUnlocked(this.session.store.save, stage.id);
    const cleared = this.session.store.save.clearedStages.includes(stage.id);
    const canResume = this.session.store.save.checkpoint?.stageId === stage.id;
    if (environment.id !== this.currentEnvironment) {
      this.currentEnvironment = environment.id;
      this.backgrounds.forEach((image) => image.destroy());
      this.addEnvironment();
      this.session.audio.startMusic(stage.music);
    }
    this.cards.forEach((card, index) => {
      const selected = index === this.selected;
      card.setStrokeStyle(1, selected ? COLORS.cash : COLORS.border, selected ? 1 : 0.65);
      setHover(this.nameLabels[index * 2]!, selected);
    });
    this.stageTitle.setText(`${String(stage.id).padStart(2, "0")}  ${stage.name.toUpperCase()}`);
    this.stageEnvironment.setText(`${environment.name.toUpperCase()}  /  BOSS: ${stage.boss.toUpperCase()}`);
    this.stageStatus.setText(cleared ? "CLEARED - REPLAY" : unlocked ? "UNLOCKED" : `LOCKED: CLEAR STAGE ${stage.id - 1}`)
      .setColor(cleared ? "#63e6be" : unlocked ? "#f6c85f" : "#ff5d73");
    this.checkpointLabel.setText(canResume ? "R: RESUME CHECKPOINT" : "R: NO CHECKPOINT").setColor(canResume ? "#63d7ff" : "#596174");
    this.selectedFighterName.setText((FIGHTERS.find((fighter) => fighter.id === this.session.store.save.selectedFighter) ?? FIGHTERS[0]!).name.toUpperCase());
    this.selectedFighterPortrait.setTexture(`${this.session.store.save.selectedFighter}-idle`);
    this.session.selectedStage = stage.id;
  }

  private go(next: SceneId, data?: object): void {
    if (!this.session.flow.can(next)) return;
    this.session.flow.transition(next);
    this.scene.start(next, data);
  }
}

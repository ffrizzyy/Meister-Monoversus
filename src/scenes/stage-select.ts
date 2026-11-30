import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { STAGES, environmentById, stageById, type EnvironmentId } from "../data/stages";
import { isStageUnlocked } from "../campaign/progression";
import { createGameTextures } from "../presentation/sprites";
import { configureRenderCamera, header, panel, text, type UiText } from "../ui/helpers";
import { COLORS, TYPE } from "../ui/theme";

const COLUMNS = 4;
const CARD_WIDTH = 86;
const CARD_HEIGHT = 38;

export class StageSelectScene extends Phaser.Scene {
  private session!: GameSession;
  private selected = 0;
  private cards: Phaser.GameObjects.Rectangle[] = [];
  private stageAccents: Phaser.GameObjects.Rectangle[] = [];
  private nameLabels: UiText[] = [];
  private statusLabels: UiText[] = [];
  private selectedFighterName!: UiText;
  private stageTitle!: UiText;
  private stageEnvironment!: UiText;
  private stageStatus!: UiText;
  private checkpointLabel!: UiText;
  private currentEnvironment: EnvironmentId = "city";
  private backgrounds: Phaser.GameObjects.Image[] = [];

  constructor() {
    super("stage-select");
  }

  init(): void {
    this.cards = [];
    this.stageAccents = [];
    this.nameLabels = [];
    this.statusLabels = [];
    this.backgrounds = [];
  }

  create(): void {
    configureRenderCamera(this);
    this.session = sessionFromRegistry(this);
    this.session.audio.unlock();
    createGameTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);
    const initial = STAGES.findIndex((stage) => stage.id === this.session.selectedStage);
    this.selected = initial >= 0 ? initial : 0;
    this.currentEnvironment = STAGES[this.selected]!.environment;
    this.session.audio.startMusic(stageById(STAGES[this.selected]!.id).music);
    this.addEnvironment();
    panel(this, 192, 108, 384, 216, COLORS.background, 0.72);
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
    header(this, "STAGE SELECT");
    text(this, 372, 9, `${this.session.store.save.clearedStages.length} / 12 CLEARED`, TYPE.tiny, COLORS.health).setOrigin(1, 0);
    this.selectedFighterName = text(this, 372, 20, "", TYPE.body).setOrigin(1, 0);
    text(this, 372, 31, "C CHANGE FIGHTER", TYPE.tiny, COLORS.muted).setOrigin(1, 0);
  }

  private createGrid(): void {
    STAGES.forEach((stage, index) => {
      const column = index % COLUMNS;
      const row = Math.floor(index / COLUMNS);
      const x = 55 + column * 94;
      const y = 63 + row * 42;
      const environment = environmentById(stage.environment);
      const unlocked = isStageUnlocked(this.session.store.save, stage.id);
      const cleared = this.session.store.save.clearedStages.includes(stage.id);
      const card = panel(this, x, y, CARD_WIDTH, CARD_HEIGHT, COLORS.panel);
      card.setInteractive({ useHandCursor: true });
      card.on("pointerover", () => this.select(index));
      card.on("pointerdown", () => {
        this.select(index);
        this.startStage(false);
      });
      const accent = this.add.rectangle(x, y - 18, CARD_WIDTH - 2, 2, unlocked ? environment.fog : COLORS.locked);
      const cardName = stage.name.length > 13 ? stage.name.split(" ")[0]! : stage.name;
      const name = text(this, x - 39, y - 14, cardName.toUpperCase(), TYPE.tiny, unlocked ? COLORS.text : COLORS.locked);
      const envLabel = text(this, x - 39, y - 3, environment.name.toUpperCase(), TYPE.tiny, unlocked ? COLORS.muted : COLORS.locked);
      const status = text(this, x - 39, y + 8, cleared ? "CLEARED" : unlocked ? "OPEN" : `LOCK S${stage.id - 1}`, TYPE.tiny, cleared ? COLORS.health : unlocked ? COLORS.meter : COLORS.danger);
      this.cards.push(card);
      this.stageAccents.push(accent);
      this.nameLabels.push(name, envLabel);
      this.statusLabels.push(status);
    });
  }

  private createDetails(): void {
    panel(this, 192, 185, 368, 26, COLORS.panelDeep);
    this.add.rectangle(192, 172, 368, 2, COLORS.accent);
    this.stageTitle = text(this, 12, 175, "", TYPE.body);
    this.stageEnvironment = text(this, 12, 186, "", TYPE.tiny, COLORS.muted);
    this.stageStatus = text(this, 372, 175, "", TYPE.tiny, COLORS.health).setOrigin(1, 0);
    this.checkpointLabel = text(this, 372, 186, "", TYPE.tiny, COLORS.accent).setOrigin(1, 0);
    text(this, 192, 203, "ARROWS MOVE  ENTER START  R RESUME  C FIGHTER  ESC TITLE", TYPE.tiny, COLORS.text).setOrigin(0.5, 0);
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
      this.stageStatus.setText(`LOCKED: CLEAR STAGE ${stage.id - 1}`).setColor(COLORS.danger);
      this.session.audio.playSfx("hurt");
      return;
    }
    if (resume && this.session.store.save.checkpoint?.stageId !== stage.id) {
      this.stageStatus.setText("NO CHECKPOINT FOR THIS STAGE").setColor(COLORS.danger);
      this.session.audio.playSfx("hurt");
      return;
    }
    if (resume) {
      const checkpoint = this.session.store.save.checkpoint!;
      this.session.store.save.selectedFighter = checkpoint.fighterId;
      this.session.store.persist();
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
      const available = isStageUnlocked(this.session.store.save, STAGES[index]!.id);
      const highlight = selected ? (available ? COLORS.alien : COLORS.impact) : COLORS.border;
      card.setFillStyle(selected ? highlight : COLORS.panel, 1).setStrokeStyle(2, selected ? COLORS.void : COLORS.border, 1);
      this.nameLabels[index * 2]!.setColor(selected ? COLORS.void : available ? COLORS.text : COLORS.locked);
      this.nameLabels[index * 2 + 1]!.setColor(selected ? COLORS.void : available ? COLORS.muted : COLORS.locked);
      this.statusLabels[index]!.setColor(selected ? COLORS.void : this.session.store.save.clearedStages.includes(STAGES[index]!.id) ? COLORS.alien : available ? COLORS.arc : COLORS.impact);
      this.stageAccents[index]!.setFillStyle(selected ? COLORS.void : environmentById(STAGES[index]!.environment).fog, 1);
    });
    this.stageTitle.setText(`${String(stage.id).padStart(2, "0")}  ${stage.name.toUpperCase()}`);
    this.stageEnvironment.setText(`${environment.name.toUpperCase()}  /  BOSS: ${stage.boss.toUpperCase()}`);
    this.stageStatus.setText(cleared ? "CLEARED - REPLAY" : unlocked ? "UNLOCKED" : `LOCKED: CLEAR STAGE ${stage.id - 1}`)
      .setColor(cleared ? COLORS.health : unlocked ? COLORS.meter : COLORS.danger);
    this.checkpointLabel.setText(canResume ? "R: RESUME CHECKPOINT" : "R: NO CHECKPOINT").setColor(canResume ? COLORS.accent : COLORS.locked);
    this.selectedFighterName.setText((FIGHTERS.find((fighter) => fighter.id === this.session.store.save.selectedFighter) ?? FIGHTERS[0]!).name.toUpperCase());
    this.session.selectedStage = stage.id;
  }

  private go(next: SceneId, data?: object): void {
    if (!this.session.flow.can(next)) return;
    this.session.flow.transition(next);
    this.scene.start(next, data);
  }
}

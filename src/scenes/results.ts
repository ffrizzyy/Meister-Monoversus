import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { STAGES, environmentById, stageById } from "../data/stages";
import { createGameTextures } from "../presentation/sprites";
import { panel as basePanel, text as baseText } from "../ui/helpers";
import { COLORS } from "../ui/theme";

const text = baseText as (scene: Phaser.Scene, x: number, y: number, value: string, size?: number, color?: number) => Phaser.GameObjects.Text;
const panel = basePanel as (scene: Phaser.Scene, x: number, y: number, width: number, height: number, fill?: number, alpha?: number) => Phaser.GameObjects.Rectangle;

function formatTime(frames: number): string {
  const totalSeconds = Math.max(0, Math.floor(frames / 60));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export class ResultsScene extends Phaser.Scene {
  private session!: GameSession;
  private stageId = 1;
  private stageName = "NO RESULT";
  private cashEarned = 0;
  private bonus = 0;
  private kills = 0;
  private timeFrames = 0;
  private newUnlocks: string[] = [];
  private stageTitle!: Phaser.GameObjects.Text;
  private stageSubtitle!: Phaser.GameObjects.Text;
  private cashValue!: Phaser.GameObjects.Text;
  private bonusValue!: Phaser.GameObjects.Text;
  private killsValue!: Phaser.GameObjects.Text;
  private timeValue!: Phaser.GameObjects.Text;
  private unlockText!: Phaser.GameObjects.Text;
  private continueText!: Phaser.GameObjects.Text;

  constructor() {
    super("results");
  }

  create(): void {
    this.session = sessionFromRegistry(this);
    this.session.audio.unlock();
    createGameTextures(this);
    const result = this.session.lastResult;
    const fallback = STAGES.find((stage) => stage.id === this.session.selectedStage) ?? STAGES[0]!;
    const stage = result ? STAGES.find((candidate) => candidate.id === result.stageId) ?? fallback : fallback;
    this.stageId = stage.id;
    this.stageName = result ? result.stageName || stage.name : "NO RESULT";
    this.cashEarned = result?.cashEarned ?? 0;
    this.bonus = result?.bonus ?? 0;
    this.kills = result?.kills ?? 0;
    this.timeFrames = result?.timeFrames ?? 0;
    this.newUnlocks = result?.newUnlocks ?? [];
    const environment = environmentById(stage.environment);
    this.session.audio.startMusic(stage.music);
    this.cameras.main.setBackgroundColor(environment.sky);
    this.add.image(0, 0, `${environment.id}-far`).setOrigin(0);
    this.add.image(0, 0, `${environment.id}-mid`).setOrigin(0);
    this.add.image(0, 0, `${environment.id}-ground`).setOrigin(0);
    panel(this, 192, 108, 380, 204, COLORS.background, 0.76);
    this.createDisplay();
    this.bindKeyboard();
  }

  private createDisplay(): void {
    text(this, 192, 12, "STAGE CLEAR", 16, COLORS.cash).setOrigin(0.5, 0);
    this.stageTitle = text(this, 192, 34, this.stageName.toUpperCase(), 10, COLORS.text).setOrigin(0.5, 0);
    this.stageSubtitle = text(this, 192, 48, `STAGE ${String(this.stageId).padStart(2, "0")}  /  ${environmentById(stageById(this.stageId).environment).name.toUpperCase()}`, 6, COLORS.muted).setOrigin(0.5, 0);

    panel(this, 192, 104, 290, 74, COLORS.panel, 0.97);
    text(this, 57, 73, "CASH EARNED", 6, COLORS.muted);
    this.cashValue = text(this, 57, 84, `$${this.cashEarned}`, 13, COLORS.cash);
    text(this, 202, 73, "CLEAR BONUS", 6, COLORS.muted);
    this.bonusValue = text(this, 202, 84, `$${this.bonus}`, 13, COLORS.health);
    text(this, 57, 111, "KILLS", 6, COLORS.muted);
    this.killsValue = text(this, 57, 122, String(this.kills), 11, COLORS.text);
    text(this, 202, 111, "TIME", 6, COLORS.muted);
    this.timeValue = text(this, 202, 122, formatTime(this.timeFrames), 11, COLORS.text);

    panel(this, 192, 159, 290, 37, COLORS.panel, 0.97);
    text(this, 57, 145, "NEW UNLOCKS", 6, COLORS.accent);
    const unlockNames = this.newUnlocks.map((name) => FIGHTERS.find((fighter) => fighter.id === name || fighter.name === name)?.name ?? name.replaceAll("-", " ").toUpperCase());
    this.unlockText = text(this, 57, 156, unlockNames.length > 0 ? unlockNames.join(" / ").toUpperCase() : "NONE", 7, unlockNames.length > 0 ? COLORS.cash : COLORS.muted)
      .setWordWrapWidth(260);

    this.continueText = text(this, 192, 188, this.stageId === 12 ? "ENTER: FINAL VICTORY" : "ENTER: UPGRADE SHOP", 7, COLORS.cash).setOrigin(0.5, 0);
    this.continueText.setInteractive({ useHandCursor: true });
    this.continueText.on("pointerdown", () => this.continueCampaign());
    const stageSelect = text(this, 192, 199, "S / ESC: STAGE SELECT", 6, COLORS.text).setOrigin(0.5, 0);
    stageSelect.setInteractive({ useHandCursor: true });
    stageSelect.on("pointerdown", () => this.go("stage-select"));
  }

  private bindKeyboard(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat) return;
      switch (event.key) {
        case "Enter":
        case " ":
          this.continueCampaign();
          break;
        case "s":
        case "S":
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

  private continueCampaign(): void {
    this.session.audio.playSfx("confirm");
    this.go(this.stageId === 12 ? "ending" : "shop");
  }

  private go(next: SceneId): void {
    if (!this.session.flow.can(next)) return;
    this.session.flow.transition(next);
    this.scene.start(next);
  }
}

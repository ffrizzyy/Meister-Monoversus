import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { STAGES, environmentById, stageById } from "../data/stages";
import { createGameTextures } from "../presentation/sprites";
import { brandMask, button, configureRenderCamera, panel, text, type UiText } from "../ui/helpers";
import { COLORS, TYPE } from "../ui/theme";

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
  private stageTitle!: UiText;
  private stageSubtitle!: UiText;
  private cashValue!: UiText;
  private bonusValue!: UiText;
  private killsValue!: UiText;
  private timeValue!: UiText;
  private unlockText!: UiText;
  private continueText!: UiText;

  constructor() {
    super("results");
  }

  create(): void {
    configureRenderCamera(this);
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
    panel(this, 192, 108, 384, 216, COLORS.background, 0.8);
    this.createDisplay();
    this.bindKeyboard();
  }

  private createDisplay(): void {
    brandMask(this, 28, 20, 1);
    text(this, 204, 8, "STAGE CLEAR", TYPE.display, COLORS.alien).setOrigin(0.5, 0);
    this.add.rectangle(192, 35, 240, 2, COLORS.alien);
    this.stageTitle = text(this, 192, 40, this.stageName.toUpperCase(), TYPE.heading, COLORS.text).setOrigin(0.5, 0);
    this.stageSubtitle = text(this, 192, 58, `STAGE ${String(this.stageId).padStart(2, "0")}  /  ${environmentById(stageById(this.stageId).environment).name.toUpperCase()}`, TYPE.tiny, COLORS.muted).setOrigin(0.5, 0);

    panel(this, 192, 106, 360, 76, COLORS.panelDeep);
    this.add.rectangle(192, 68, 360, 2, COLORS.accent);
    this.add.rectangle(192, 105, 2, 66, COLORS.border);
    this.add.rectangle(192, 113, 344, 2, COLORS.border);
    text(this, 28, 77, "CASH EARNED", TYPE.tiny, COLORS.muted);
    this.cashValue = text(this, 28, 89, `$${this.cashEarned}`, TYPE.title, COLORS.cash);
    text(this, 204, 77, "CLEAR BONUS", TYPE.tiny, COLORS.muted);
    this.bonusValue = text(this, 204, 89, `$${this.bonus}`, TYPE.title, COLORS.health);
    text(this, 28, 117, "KILLS", TYPE.tiny, COLORS.muted);
    this.killsValue = text(this, 28, 127, String(this.kills), TYPE.heading, COLORS.text);
    text(this, 204, 117, "TIME", TYPE.tiny, COLORS.muted);
    this.timeValue = text(this, 204, 127, formatTime(this.timeFrames), TYPE.heading, COLORS.text);

    panel(this, 192, 167, 360, 34, COLORS.panel);
    text(this, 24, 155, "NEW UNLOCKS", TYPE.tiny, COLORS.accent);
    const unlockNames = this.newUnlocks.map((name) => FIGHTERS.find((fighter) => fighter.id === name || fighter.name === name)?.name ?? name.replaceAll("-", " ").toUpperCase());
    this.unlockText = text(this, 24, 166, unlockNames.length > 0 ? unlockNames.join(" / ").toUpperCase() : "NONE", TYPE.body, unlockNames.length > 0 ? COLORS.cash : COLORS.muted)
      .setWordWrapWidth(336);

    const continueButton = button(this, 104, 194, 184, 20, this.stageId === 12 ? "ENTER: FINAL VICTORY" : "ENTER: UPGRADE SHOP", () => this.continueCampaign(), COLORS.alien, true);
    this.continueText = continueButton.label;
    button(this, 288, 194, 168, 20, "S / ESC: STAGE SELECT", () => {
      this.session.audio.playSfx("select");
      this.go("stage-select");
    }, COLORS.accent);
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

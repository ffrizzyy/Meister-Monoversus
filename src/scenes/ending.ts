import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { UPGRADES } from "../data/upgrades";
import { STAGES } from "../data/stages";
import { createGameTextures } from "../presentation/sprites";
import { unlockedFighters } from "../roster/unlock";
import { panel as basePanel, text as baseText } from "../ui/helpers";
import { COLORS } from "../ui/theme";

const text = baseText as (scene: Phaser.Scene, x: number, y: number, value: string, size?: number, color?: number) => Phaser.GameObjects.Text;
const panel = basePanel as (scene: Phaser.Scene, x: number, y: number, width: number, height: number, fill?: number, alpha?: number) => Phaser.GameObjects.Rectangle;

function formatTime(frames: number): string {
  const totalSeconds = Math.max(0, Math.floor(frames / 60));
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

export class EndingScene extends Phaser.Scene {
  private session!: GameSession;

  constructor() {
    super("ending");
  }

  create(): void {
    this.session = sessionFromRegistry(this);
    this.session.audio.unlock();
    this.session.audio.startMusic("mothership");
    createGameTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.add.image(0, 0, "mothership-far").setOrigin(0);
    this.add.image(0, 0, "mothership-mid").setOrigin(0);
    this.add.image(0, 0, "mothership-ground").setOrigin(0);
    panel(this, 192, 108, 380, 204, COLORS.background, 0.76);
    this.createDisplay();
    this.bindKeyboard();
  }

  private createDisplay(): void {
    const save = this.session.store.save;
    const result = this.session.lastResult;
    const fighter = FIGHTERS.find((candidate) => candidate.id === save.selectedFighter) ?? FIGHTERS[0]!;
    let upgradeTiers = 0;
    for (const candidate of FIGHTERS) {
      const ranks = save.upgrades[candidate.id];
      if (!ranks) continue;
      for (const upgrade of UPGRADES) upgradeTiers += Number(ranks[upgrade.id] ?? 0);
    }

    text(this, 192, 10, "VICTORY", 20, COLORS.cash).setOrigin(0.5, 0);
    text(this, 192, 34, "THE MONOVERSUS IS YOURS", 8, COLORS.accent).setOrigin(0.5, 0);
    text(this, 192, 47, "THE THRONE FALLS. THE CITY CAN BREATHE AGAIN.", 6, COLORS.muted).setOrigin(0.5, 0);

    panel(this, 104, 115, 176, 104, COLORS.panel, 0.96);
    this.add.image(104, 91, `${fighter.id}-idle`).setScale(1.7);
    text(this, 104, 123, fighter.name.toUpperCase(), 9, COLORS.text).setOrigin(0.5, 0);
    text(this, 104, 136, `${fighter.archetype.toUpperCase()} CHAMPION`, 6, COLORS.accent).setOrigin(0.5, 0);
    text(this, 104, 150, `FINAL STAGE: ${result?.stageName.toUpperCase() ?? STAGES[11]!.name.toUpperCase()}`, 6, COLORS.muted).setOrigin(0.5, 0);
    text(this, 104, 163, `KILLS ${result?.kills ?? 0}  TIME ${formatTime(result?.timeFrames ?? 0)}`, 6, COLORS.text).setOrigin(0.5, 0);
    text(this, 104, 178, "THANK YOU FOR PLAYING", 6, COLORS.cash).setOrigin(0.5, 0);

    panel(this, 278, 115, 162, 104, COLORS.panel, 0.96);
    text(this, 205, 72, "CAMPAIGN RECORD", 7, COLORS.cash);
    this.addStat(205, 88, "STAGES CLEARED", `${save.clearedStages.length} / 12`, COLORS.health);
    this.addStat(205, 104, "FIGHTERS UNLOCKED", `${unlockedFighters(save).length} / 8`, COLORS.accent);
    this.addStat(205, 120, "CASH REMAINING", `$${save.cash}`, COLORS.cash);
    this.addStat(205, 136, "UPGRADE TIERS", String(upgradeTiers), COLORS.meter);
    this.addStat(205, 152, "HEALING ITEMS", String(save.healingItems), COLORS.health);
    this.addStat(205, 168, "FINAL CLEAR BONUS", `$${result?.bonus ?? 0}`, COLORS.cash);

    const title = text(this, 192, 187, "ENTER: TITLE", 7, COLORS.cash).setOrigin(0.5, 0);
    title.setInteractive({ useHandCursor: true });
    title.on("pointerdown", () => this.go("title"));
    const stages = text(this, 192, 199, "R: STAGE SELECT", 6, COLORS.text).setOrigin(0.5, 0);
    stages.setInteractive({ useHandCursor: true });
    stages.on("pointerdown", () => this.go("stage-select"));
  }

  private addStat(x: number, y: number, label: string, value: string, color: number): void {
    text(this, x, y, label, 6, COLORS.muted);
    text(this, 353, y, value, 7, color).setOrigin(1, 0);
  }

  private bindKeyboard(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat) return;
      switch (event.key) {
        case "Enter":
        case " ":
          this.session.audio.playSfx("confirm");
          this.go("title");
          break;
        case "r":
        case "R":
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

  private go(next: SceneId): void {
    if (!this.session.flow.can(next)) return;
    this.session.flow.transition(next);
    this.scene.start(next);
  }
}

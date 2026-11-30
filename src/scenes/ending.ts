import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { UPGRADES } from "../data/upgrades";
import { STAGES } from "../data/stages";
import { createGameTextures } from "../presentation/sprites";
import { unlockedFighters } from "../roster/unlock";
import { brandMask, button, configureRenderCamera, panel, portrait, text } from "../ui/helpers";
import { COLORS, TYPE } from "../ui/theme";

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
    configureRenderCamera(this);
    this.session = sessionFromRegistry(this);
    this.session.audio.unlock();
    this.session.audio.startMusic("mothership");
    createGameTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.add.image(0, 0, "mothership-far").setOrigin(0);
    this.add.image(0, 0, "mothership-mid").setOrigin(0);
    this.add.image(0, 0, "mothership-ground").setOrigin(0);
    panel(this, 192, 108, 384, 216, COLORS.background, 0.8);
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

    brandMask(this, 36, 20, 2);
    text(this, 208, 8, "VICTORY", TYPE.display, COLORS.alien).setOrigin(0.5, 0);
    this.add.rectangle(192, 35, 180, 2, COLORS.alien);
    text(this, 192, 40, "THE MONOVERSUS IS YOURS", TYPE.heading, COLORS.arc).setOrigin(0.5, 0);
    text(this, 192, 58, "THE THRONE FALLS. THE CITY CAN BREATHE AGAIN.", TYPE.tiny, COLORS.muted).setOrigin(0.5, 0);

    panel(this, 104, 126, 176, 112, COLORS.panelDeep);
    this.add.rectangle(104, 70, 176, 2, COLORS.cash);
    portrait(this, 104, 102, `${fighter.id}-idle`, 2).setCrop(8, 8, 24, 24);
    text(this, 104, 122, fighter.name.toUpperCase(), TYPE.heading, COLORS.text).setOrigin(0.5, 0);
    text(this, 104, 142, `${fighter.archetype.toUpperCase()} CHAMPION`, TYPE.tiny, COLORS.accent).setOrigin(0.5, 0);
    text(this, 104, 152, `FINAL: ${result?.stageName.toUpperCase() ?? STAGES[11]!.name.toUpperCase()}`, TYPE.tiny, COLORS.muted).setOrigin(0.5, 0);
    text(this, 104, 162, `KILLS ${result?.kills ?? 0}  TIME ${formatTime(result?.timeFrames ?? 0)}`, TYPE.tiny, COLORS.text).setOrigin(0.5, 0);
    text(this, 104, 172, "THANK YOU FOR PLAYING", TYPE.tiny, COLORS.cash).setOrigin(0.5, 0);

    panel(this, 286, 126, 172, 112, COLORS.panel);
    this.add.rectangle(286, 70, 172, 2, COLORS.accent);
    text(this, 212, 78, "CAMPAIGN RECORD", TYPE.body, COLORS.cash);
    this.addStat(212, 94, "STAGES CLEARED", `${save.clearedStages.length} / 12`, COLORS.health);
    this.addStat(212, 108, "FIGHTERS UNLOCKED", `${unlockedFighters(save).length} / 8`, COLORS.accent);
    this.addStat(212, 122, "CASH REMAINING", `$${save.cash}`, COLORS.cash);
    this.addStat(212, 136, "UPGRADE TIERS", String(upgradeTiers), COLORS.meter);
    this.addStat(212, 150, "HEALING ITEMS", String(save.healingItems), COLORS.health);
    this.addStat(212, 164, "FINAL CLEAR BONUS", `$${result?.bonus ?? 0}`, COLORS.cash);

    button(this, 80, 194, 136, 20, "ENTER: TITLE", () => {
      this.session.audio.playSfx("confirm");
      this.go("title");
    }, COLORS.alien, true);
    button(this, 304, 194, 136, 20, "R / ESC: STAGE SELECT", () => {
      this.session.audio.playSfx("select");
      this.go("stage-select");
    }, COLORS.accent);
  }

  private addStat(x: number, y: number, label: string, value: string, color: number): void {
    text(this, x, y, label, TYPE.tiny, COLORS.muted);
    text(this, 356, y, value, TYPE.body, color).setOrigin(1, 0);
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

  private go(next: SceneId): void {
    if (!this.session.flow.can(next)) return;
    this.session.flow.transition(next);
    this.scene.start(next);
  }
}

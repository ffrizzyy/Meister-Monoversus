import Phaser from "phaser";
import { createSession } from "./session";
import { createGameTextures } from "../../presentation/sprites";
import { GAME_HEIGHT, GAME_WIDTH } from "../constants";
import { brandLogo, configureRenderCamera, text } from "../../ui/helpers";
import { COLORS, TYPE } from "../../ui/theme";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload(): void {
    this.load.image("brand-logo", "branding/champion-primary.png");
    this.load.image("brand-mask", "branding/hive-mask.png");
  }

  create(): void {
    configureRenderCamera(this);
    const session = createSession();
    this.registry.set("session", session);
    createGameTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);
    brandLogo(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30);
    text(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20, "BUILDING THE FIGHT...", TYPE.body, COLORS.arc).setOrigin(0.5);
    const unlock = (): void => session.audio.unlock();
    this.input.keyboard?.on("keydown", unlock);
    this.input.on("pointerdown", unlock);
    this.time.delayedCall(180, () => {
      session.flow.transition("title");
      this.scene.start("title");
    });
  }
}

import Phaser from "phaser";
import { createSession } from "./session";
import { createGameTextures } from "../../presentation/sprites";
import { GAME_HEIGHT, GAME_WIDTH } from "../constants";
import { text } from "../../ui/helpers";
import { COLORS } from "../../ui/theme";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  create(): void {
    const session = createSession();
    this.registry.set("session", session);
    createGameTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);
    text(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 8, "MEISTER MONOVERSUS", 18, COLORS.cash).setOrigin(0.5);
    text(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 18, "BUILDING THE FIGHT...", 8, COLORS.accent).setOrigin(0.5);
    const unlock = (): void => session.audio.unlock();
    this.input.keyboard?.on("keydown", unlock);
    this.input.on("pointerdown", unlock);
    this.time.delayedCall(180, () => {
      session.flow.transition("title");
      this.scene.start("title");
    });
  }
}

import Phaser from "phaser";
import { BootScene } from "./core/phaser/boot";
import { TitleScene } from "./scenes/title";
import { CharSelectScene } from "./scenes/char-select";
import { StageSelectScene } from "./scenes/stage-select";
import { StageScene, TrainingScene, BossTestScene, StressScene } from "./scenes/stage";
import { ResultsScene } from "./scenes/results";
import { ShopScene } from "./scenes/shop";
import { EndingScene } from "./scenes/ending";
import { GAME_HEIGHT, GAME_WIDTH } from "./core/constants";

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: "#080b12",
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  scene: [BootScene, TitleScene, CharSelectScene, StageSelectScene, StageScene, TrainingScene, BossTestScene, StressScene, ResultsScene, ShopScene, EndingScene],
});

function fitIntegerScale(): void {
  const deviceScale = window.devicePixelRatio || 1;
  const pixelScale = Math.max(1, Math.floor(Math.min(
    window.innerWidth * deviceScale / GAME_WIDTH,
    window.innerHeight * deviceScale / GAME_HEIGHT,
  )));
  const scale = pixelScale / deviceScale;
  game.canvas.style.width = `${GAME_WIDTH * scale}px`;
  game.canvas.style.height = `${GAME_HEIGHT * scale}px`;
  game.canvas.style.imageRendering = "pixelated";
}

window.addEventListener("resize", fitIntegerScale);
fitIntegerScale();
void game;

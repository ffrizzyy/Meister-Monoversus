import "@fontsource/pixelify-sans/latin-400.css";
import Phaser from "phaser";
import { BootScene } from "./core/phaser/boot";
import { TitleScene } from "./scenes/title";
import { CharSelectScene } from "./scenes/char-select";
import { StageSelectScene } from "./scenes/stage-select";
import { StageScene, TrainingScene, BossTestScene, StressScene } from "./scenes/stage";
import { ResultsScene } from "./scenes/results";
import { ShopScene } from "./scenes/shop";
import { EndingScene } from "./scenes/ending";
import { GAME_HEIGHT, GAME_WIDTH, RENDER_HEIGHT, RENDER_SCALE, RENDER_WIDTH, snapDisplayScale } from "./core/constants";

await document.fonts.load('400 16px "Pixelify Sans"');

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: RENDER_WIDTH,
  height: RENDER_HEIGHT,
  backgroundColor: "#0b0e1a",
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  scene: [BootScene, TitleScene, CharSelectScene, StageSelectScene, StageScene, TrainingScene, BossTestScene, StressScene, ResultsScene, ShopScene, EndingScene],
});

let observedCanvas: HTMLCanvasElement | null = null;
let pixelRatioQuery: MediaQueryList | null = null;

function fitCanvasScale(): void {
  if (!game.canvas) return;
  const deviceScale = window.devicePixelRatio || 1;
  const fitScale = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
  const idealPixelScale = fitScale * deviceScale;
  // Stable display scales keep the pixel-art canvas crisp while font textures retain their detail.
  const pixelScale = snapDisplayScale(idealPixelScale);
  const scale = pixelScale / deviceScale;
  const width = `${GAME_WIDTH * scale}px`;
  const height = `${GAME_HEIGHT * scale}px`;
  if (game.canvas.style.width !== width) game.canvas.style.width = width;
  if (game.canvas.style.height !== height) game.canvas.style.height = height;
  game.canvas.style.imageRendering = pixelScale % RENDER_SCALE === 0 ? "pixelated" : "auto";
  // Phaser caches CSS bounds for pointer transforms, so manual scaling must refresh them.
  game.scale.refresh();
}

function observeCanvas(): void {
  fitCanvasScale();
  requestAnimationFrame(fitCanvasScale);
  const ratio = window.devicePixelRatio || 1;
  const media = `(resolution: ${ratio}dppx)`;
  if (pixelRatioQuery?.media !== media) {
    pixelRatioQuery?.removeEventListener("change", observeCanvas);
    pixelRatioQuery = window.matchMedia(media);
    pixelRatioQuery.addEventListener("change", observeCanvas);
  }
  if (game.canvas && observedCanvas !== game.canvas) {
    observedCanvas = game.canvas;
    new ResizeObserver(fitCanvasScale).observe(game.canvas);
  }
}

window.addEventListener("resize", observeCanvas);
window.addEventListener("load", observeCanvas);
game.events.once(Phaser.Core.Events.READY, observeCanvas);
requestAnimationFrame(observeCanvas);
window.setTimeout(observeCanvas, 0);
observeCanvas();
void game;

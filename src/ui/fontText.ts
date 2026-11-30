import Phaser from "phaser";

const FONT_FAMILY = '"Pixelify Sans"';
const TEXT_RESOLUTION = 8;

function normalize(value: string): string {
  return value
    .replaceAll("—", "-")
    .replaceAll("–", "-")
    .replaceAll("’", "'")
    .replaceAll("×", "X")
    .replaceAll("\t", " ")
    .toUpperCase();
}

function cssColor(color: number | string): string {
  return typeof color === "number" ? `#${color.toString(16).padStart(6, "0")}` : color;
}

export class UiText extends Phaser.GameObjects.Text {
  constructor(scene: Phaser.Scene, x: number, y: number, value: string, size = 10, color: number | string = 0xffffff) {
    super(scene, Math.round(x), Math.round(y), normalize(value), {
      fontFamily: FONT_FAMILY,
      fontSize: `${Math.max(6, Math.round(size))}px`,
      fontStyle: "normal",
      color: cssColor(color),
      resolution: TEXT_RESOLUTION,
      lineSpacing: 2,
    });
    this.setOrigin(0, 0);
    scene.add.existing(this);
  }

  override setText(value: string | string[]): this {
    return super.setText(Array.isArray(value) ? value.map(normalize) : normalize(value));
  }

  override setColor(color: number | string | CanvasGradient | CanvasPattern): this {
    return super.setColor(typeof color === "number" ? cssColor(color) : color);
  }
}

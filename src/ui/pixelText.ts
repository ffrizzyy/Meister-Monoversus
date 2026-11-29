import Phaser from "phaser";

const BODY_FONT = '"Pixelify Sans"';
const OVERSAMPLE = 4;
let textureId = 0;

function normalize(value: string): string {
  return value
    .replaceAll("—", "-")
    .replaceAll("–", "-")
    .replaceAll("’", "'")
    .replaceAll("×", "X")
    .toUpperCase();
}

function font(size: number, oversampled = false): string {
  const pixels = size * (oversampled ? OVERSAMPLE : 1);
  return `400 ${pixels}px ${BODY_FONT}`;
}

function wrap(value: string, maxWidth: number, size: number): string[] {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context unavailable");
  context.font = font(size, true);
  const lines: string[] = [];
  for (const paragraph of normalize(value).split("\n")) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const candidate = line ? `${line} ${word}` : word;
      if (context.measureText(candidate).width <= maxWidth * OVERSAMPLE) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      if (context.measureText(word).width <= maxWidth * OVERSAMPLE) {
        line = word;
        continue;
      }
      for (const character of word) {
        if (context.measureText(line + character).width > maxWidth * OVERSAMPLE && line) {
          lines.push(line);
          line = "";
        }
        line += character;
      }
    }
    lines.push(line);
  }
  return lines;
}

function createTexture(scene: Phaser.Scene, value: string, size: number, maxWidth: number): { key: string; width: number; height: number } {
  const fontSize = Math.max(6, Math.round(size));
  const lineHeight = Math.ceil(fontSize * 1.2);
  const lines = wrap(value, maxWidth, fontSize);
  const measureCanvas = document.createElement("canvas");
  const measure = measureCanvas.getContext("2d");
  if (!measure) throw new Error("Canvas 2D context unavailable");
  measure.font = font(fontSize, true);
  const measuredWidth = Math.max(1, ...lines.map((line) => measure.measureText(line).width));
  const highWidth = Math.max(OVERSAMPLE, Math.ceil(measuredWidth));
  const highHeight = Math.max(OVERSAMPLE, lines.length * lineHeight * OVERSAMPLE);
  const highCanvas = document.createElement("canvas");
  highCanvas.width = highWidth;
  highCanvas.height = highHeight;
  const highContext = highCanvas.getContext("2d");
  if (!highContext) throw new Error("Canvas 2D context unavailable");
  highContext.font = font(fontSize, true);
  highContext.textBaseline = "top";
  highContext.fillStyle = "#ffffff";
  lines.forEach((line, index) => highContext.fillText(line, 0, index * lineHeight * OVERSAMPLE));

  const source = highContext.getImageData(0, 0, highWidth, highHeight);
  const width = Math.ceil(highWidth / OVERSAMPLE);
  const height = Math.ceil(highHeight / OVERSAMPLE);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context unavailable");
  const output = context.createImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let alpha = 0;
      for (let sampleY = 0; sampleY < OVERSAMPLE; sampleY += 1) {
        for (let sampleX = 0; sampleX < OVERSAMPLE; sampleX += 1) {
          const sourceX = x * OVERSAMPLE + sampleX;
          const sourceY = y * OVERSAMPLE + sampleY;
          if (sourceX >= highWidth || sourceY >= highHeight) continue;
          alpha += source.data[(sourceY * highWidth + sourceX) * 4 + 3]!;
        }
      }
      const offset = (y * width + x) * 4;
      output.data[offset] = 255;
      output.data[offset + 1] = 255;
      output.data[offset + 2] = 255;
      output.data[offset + 3] = alpha >= OVERSAMPLE * OVERSAMPLE * 128 ? 255 : 0;
    }
  }
  context.putImageData(output, 0, 0);
  const key = `pixel-text-${textureId++}`;
  scene.textures.addCanvas(key, canvas);
  return { key, width, height };
}

export class PixelText extends Phaser.GameObjects.Image {
  private currentText: string;
  private readonly fontSize: number;
  private wrapWidth: number;
  private textureKey: string;

  constructor(scene: Phaser.Scene, x: number, y: number, value: string, size = 10, color: number | string = 0xffffff) {
    const fontSize = Math.max(6, Math.round(size));
    const texture = createTexture(scene, value, fontSize, Number.POSITIVE_INFINITY);
    super(scene, Math.round(x), Math.round(y), texture.key);
    this.currentText = value;
    this.fontSize = fontSize;
    this.wrapWidth = Number.POSITIVE_INFINITY;
    this.textureKey = texture.key;
    this.setOrigin(0, 0);
    this.setColor(color);
    scene.add.existing(this);
  }

  get text(): string {
    return this.currentText;
  }

  set text(value: string) {
    this.setText(value);
  }

  setText(value: string): this {
    if (value === this.currentText && this.wrapWidth === Number.POSITIVE_INFINITY) return this;
    const texture = createTexture(this.scene, value, this.fontSize, this.wrapWidth);
    this.setTexture(texture.key);
    if (this.scene.textures.exists(this.textureKey)) this.scene.textures.remove(this.textureKey);
    this.textureKey = texture.key;
    this.currentText = value;
    return this;
  }

  setColor(color: number | string): this {
    const value = typeof color === "number"
      ? color
      : Phaser.Display.Color.HexStringToColor(color).color;
    this.setTint(value);
    return this;
  }

  setWordWrapWidth(width: number): this {
    this.wrapWidth = Math.max(1, Math.round(width));
    this.setText(this.currentText);
    return this;
  }

  setResolution(_resolution: number): this {
    return this;
  }

  override destroy(fromScene?: boolean): void {
    if (this.scene.textures.exists(this.textureKey)) this.scene.textures.remove(this.textureKey);
    super.destroy(fromScene);
  }
}

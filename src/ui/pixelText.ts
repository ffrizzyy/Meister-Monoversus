import Phaser from "phaser";

const BODY_FONT = '"Pixelify Sans"';
const OVERSAMPLE = 4;
let textureId = 0;

interface Glyph {
  advance: number;
  offsetX: number;
  canvas: HTMLCanvasElement | null;
}

interface GlyphSet {
  size: number;
  context: CanvasRenderingContext2D;
  glyphs: Map<string, Glyph>;
}

const glyphSets = new Map<number, GlyphSet>();

function normalize(value: string): string {
  return value
    .replaceAll("—", "-")
    .replaceAll("–", "-")
    .replaceAll("’", "'")
    .replaceAll("×", "X")
    .replaceAll("\t", " ")
    .toUpperCase();
}

function font(size: number, oversampled = false): string {
  const pixels = size * (oversampled ? OVERSAMPLE : 1);
  return `400 ${pixels}px ${BODY_FONT}`;
}

function lineHeight(size: number): number {
  return Math.ceil(size * 1.2);
}

function getGlyphSet(size: number): GlyphSet {
  const existing = glyphSets.get(size);
  if (existing) return existing;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context unavailable");
  context.font = font(size, true);
  context.fontKerning = "none";
  context.textBaseline = "top";
  const glyphSet = { size, context, glyphs: new Map<string, Glyph>() };
  glyphSets.set(size, glyphSet);
  return glyphSet;
}

function thresholdGlyph(source: ImageData, width: number, height: number): HTMLCanvasElement {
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
          if (sourceX >= source.width || sourceY >= source.height) continue;
          alpha += source.data[(sourceY * source.width + sourceX) * 4 + 3]!;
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
  return canvas;
}

function createGlyph(glyphSet: GlyphSet, character: string): Glyph {
  const measuredWidth = glyphSet.context.measureText(character).width;
  const advance = Math.max(1, Math.ceil(measuredWidth / OVERSAMPLE));
  if (character === " ") return { advance, offsetX: 0, canvas: null };

  const highWidth = Math.max(OVERSAMPLE, Math.ceil(measuredWidth) + OVERSAMPLE);
  const highHeight = Math.max(OVERSAMPLE, lineHeight(glyphSet.size) * OVERSAMPLE);
  const highCanvas = document.createElement("canvas");
  highCanvas.width = highWidth;
  highCanvas.height = highHeight;
  const highContext = highCanvas.getContext("2d");
  if (!highContext) throw new Error("Canvas 2D context unavailable");
  highContext.font = font(glyphSet.size, true);
  highContext.fontKerning = "none";
  highContext.textBaseline = "top";
  highContext.fillStyle = "#ffffff";
  highContext.fillText(character, 0, 0);

  const bitmap = thresholdGlyph(highContext.getImageData(0, 0, highWidth, highHeight), Math.ceil(highWidth / OVERSAMPLE), highHeight / OVERSAMPLE);
  const pixels = bitmap.getContext("2d")!.getImageData(0, 0, bitmap.width, bitmap.height).data;
  let left = bitmap.width;
  let right = -1;
  for (let y = 0; y < bitmap.height; y += 1) {
    for (let x = 0; x < bitmap.width; x += 1) {
      if (pixels[(y * bitmap.width + x) * 4 + 3]! === 0) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  }
  if (right < left) return { advance, offsetX: 0, canvas: null };

  const canvas = document.createElement("canvas");
  canvas.width = right - left + 1;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context unavailable");
  context.imageSmoothingEnabled = false;
  context.drawImage(bitmap, left, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  return { advance: Math.max(advance, left + canvas.width), offsetX: left, canvas };
}

function glyph(glyphSet: GlyphSet, character: string): Glyph {
  const existing = glyphSet.glyphs.get(character);
  if (existing) return existing;
  const created = createGlyph(glyphSet, character);
  glyphSet.glyphs.set(character, created);
  return created;
}

function measureLine(value: string, glyphSet: GlyphSet): number {
  let advance = 0;
  let right = 0;
  for (const character of value) {
    const shape = glyph(glyphSet, character);
    if (shape.canvas) right = Math.max(right, advance + shape.offsetX + shape.canvas.width);
    advance += shape.advance;
  }
  return Math.max(advance, right);
}

function wrap(value: string, maxWidth: number, glyphSet: GlyphSet): string[] {
  const limit = Number.isFinite(maxWidth) ? Math.max(1, Math.round(maxWidth)) : Number.POSITIVE_INFINITY;
  const lines: string[] = [];
  for (const paragraph of normalize(value).split("\n")) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const candidate = line ? `${line} ${word}` : word;
      if (measureLine(candidate, glyphSet) <= limit) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      if (measureLine(word, glyphSet) <= limit) {
        line = word;
        continue;
      }
      let chunk = "";
      for (const character of word) {
        if (chunk && measureLine(chunk + character, glyphSet) > limit) {
          lines.push(chunk);
          chunk = "";
        }
        chunk += character;
      }
      if (chunk) lines.push(chunk);
    }
    lines.push(line);
  }
  return lines;
}

function createTexture(scene: Phaser.Scene, value: string, size: number, maxWidth: number): { key: string; width: number; height: number } {
  const fontSize = Math.max(6, Math.round(size));
  const glyphSet = getGlyphSet(fontSize);
  const lines = wrap(value, maxWidth, glyphSet);
  const width = Math.max(1, ...lines.map((line) => measureLine(line, glyphSet)));
  const height = Math.max(1, lines.length * lineHeight(fontSize));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context unavailable");
  context.imageSmoothingEnabled = false;
  lines.forEach((line, index) => {
    let pen = 0;
    for (const character of line) {
      const shape = glyph(glyphSet, character);
      if (shape.canvas) context.drawImage(shape.canvas, pen + shape.offsetX, index * lineHeight(fontSize));
      pen += shape.advance;
    }
  });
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

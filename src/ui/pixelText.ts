import Phaser from "phaser";
import { TEXT_PIXEL_GRID, snapTextCoordinate } from "../core/constants";

const BODY_FONT = '"Pixelify Sans"';
const MASTER_SIZE = 32;
const MASTER_LINE_HEIGHT = Math.ceil(MASTER_SIZE * 1.2);
const OVERSAMPLE = 8;
const MIN_COVERAGE = 96;
const MIN_PUNCTUATION_COVERAGE = 32;
let textureId = 0;

interface MasterGlyph {
  advance: number;
  pixels: ImageData | null;
}

interface Glyph {
  advance: number;
  offsetX: number;
  canvas: HTMLCanvasElement | null;
}

interface GlyphSet {
  size: number;
  glyphs: Map<string, Glyph>;
}

const masterGlyphs = new Map<string, MasterGlyph>();
const glyphSets = new Map<number, GlyphSet>();
let masterContext: CanvasRenderingContext2D | null = null;

function normalize(value: string): string {
  return value
    .replaceAll("—", "-")
    .replaceAll("–", "-")
    .replaceAll("’", "'")
    .replaceAll("×", "X")
    .replaceAll("\t", " ")
    .toUpperCase();
}

function lineHeight(size: number): number {
  return Math.ceil(size * 1.2 / TEXT_PIXEL_GRID) * TEXT_PIXEL_GRID;
}

function getMasterContext(): CanvasRenderingContext2D {
  if (masterContext) return masterContext;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context unavailable");
  context.font = `400 ${MASTER_SIZE * OVERSAMPLE}px ${BODY_FONT}`;
  context.fontKerning = "none";
  context.textBaseline = "top";
  masterContext = context;
  return context;
}

function createMasterGlyph(character: string): MasterGlyph {
  const measuredWidth = getMasterContext().measureText(character).width;
  const advance = Math.max(1, Math.ceil(measuredWidth / OVERSAMPLE));
  if (character === " ") return { advance, pixels: null };

  const width = Math.max(OVERSAMPLE, Math.ceil(measuredWidth) + OVERSAMPLE);
  const height = MASTER_LINE_HEIGHT * OVERSAMPLE;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context unavailable");
  context.font = `400 ${MASTER_SIZE * OVERSAMPLE}px ${BODY_FONT}`;
  context.fontKerning = "none";
  context.textBaseline = "top";
  context.fillStyle = "#ffffff";
  context.fillText(character, 0, 0);
  return { advance, pixels: context.getImageData(0, 0, width, height) };
}

function masterGlyph(character: string): MasterGlyph {
  const existing = masterGlyphs.get(character);
  if (existing) return existing;
  const created = createMasterGlyph(character);
  masterGlyphs.set(character, created);
  return created;
}

function averageAlpha(
  source: Uint8ClampedArray,
  sourceWidth: number,
  sourceHeight: number,
  left: number,
  top: number,
  right: number,
  bottom: number,
): number {
  const x0 = Math.min(sourceWidth, Math.max(0, Math.floor(left)));
  const y0 = Math.min(sourceHeight, Math.max(0, Math.floor(top)));
  const x1 = Math.min(sourceWidth, Math.max(x0 + 1, Math.ceil(right)));
  const y1 = Math.min(sourceHeight, Math.max(y0 + 1, Math.ceil(bottom)));
  let alpha = 0;
  let samples = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      alpha += source[(y * sourceWidth + x) * 4 + 3]!;
      samples += 1;
    }
  }
  return samples > 0 ? alpha / samples : 0;
}

function createGlyph(size: number, character: string): Glyph {
  const master = masterGlyph(character);
  const scale = size / MASTER_SIZE;
  const advance = Math.max(TEXT_PIXEL_GRID, Math.ceil(master.advance * scale / TEXT_PIXEL_GRID) * TEXT_PIXEL_GRID);
  const source = master.pixels;
  if (!source) return { advance, offsetX: 0, canvas: null };

  const width = Math.max(1, Math.ceil((source.width / OVERSAMPLE) * scale));
  const height = lineHeight(size);
  const verticalScale = height / MASTER_LINE_HEIGHT;
  const coverage = character === "." || character === "," || character === ":" || character === ";"
    ? MIN_PUNCTUATION_COVERAGE
    : MIN_COVERAGE;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context unavailable");
  const output = context.createImageData(width, height);
  let left = width;
  let right = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = averageAlpha(
        source.data,
        source.width,
        source.height,
        x * OVERSAMPLE / scale,
        y * OVERSAMPLE / verticalScale,
        (x + 1) * OVERSAMPLE / scale,
        (y + 1) * OVERSAMPLE / verticalScale,
      );
      const offset = (y * width + x) * 4;
      output.data[offset] = 255;
      output.data[offset + 1] = 255;
      output.data[offset + 2] = 255;
      output.data[offset + 3] = alpha >= coverage ? 255 : 0;
      if (output.data[offset + 3] === 0) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  }
  if (right < left) return { advance, offsetX: 0, canvas: null };
  context.putImageData(output, 0, 0);
  const cropped = document.createElement("canvas");
  cropped.width = right - left + 1;
  cropped.height = height;
  const croppedContext = cropped.getContext("2d");
  if (!croppedContext) throw new Error("Canvas 2D context unavailable");
  croppedContext.imageSmoothingEnabled = false;
  croppedContext.drawImage(canvas, left, 0, cropped.width, height, 0, 0, cropped.width, height);
  return { advance: Math.max(advance, left + cropped.width), offsetX: left, canvas: cropped };
}

function getGlyphSet(size: number): GlyphSet {
  const existing = glyphSets.get(size);
  if (existing) return existing;
  const glyphSet = { size, glyphs: new Map<string, Glyph>() };
  glyphSets.set(size, glyphSet);
  return glyphSet;
}

function glyph(glyphSet: GlyphSet, character: string): Glyph {
  const existing = glyphSet.glyphs.get(character);
  if (existing) return existing;
  const created = createGlyph(glyphSet.size, character);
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
  const contentWidth = Math.max(1, ...lines.map((line) => measureLine(line, glyphSet)));
  const width = Math.ceil(contentWidth / TEXT_PIXEL_GRID) * TEXT_PIXEL_GRID;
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
    super(scene, snapTextCoordinate(x), snapTextCoordinate(y), texture.key);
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

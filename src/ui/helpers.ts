import Phaser from "phaser";
import { RENDER_SCALE } from "../core/constants";
import { UiText } from "./fontText";
import { COLORS, SPACE, TYPE } from "./theme";

export type { UiText } from "./fontText";

export function configureRenderCamera(scene: Phaser.Scene): void {
  const camera = scene.cameras.main;
  camera.stopFollow().removeBounds();
  camera.setOrigin(0, 0).setZoom(RENDER_SCALE);
  camera.scrollX = 0;
  camera.scrollY = 0;
  camera.roundPixels = true;
}

export interface UiButton {
  background: Phaser.GameObjects.Rectangle;
  label: UiText;
  shadow: Phaser.GameObjects.Rectangle;
}

export function text(scene: Phaser.Scene, x: number, y: number, value: string, size: number = TYPE.body, color: number = COLORS.text): UiText {
  return new UiText(scene, x, y, value, size, color).setOrigin(0, 0);
}

export function panel(scene: Phaser.Scene, x: number, y: number, width: number, height: number, fill: number = COLORS.panel, alpha = 1, shadowColor: number = COLORS.line): Phaser.GameObjects.Rectangle {
  const panelWidth = Math.max(2, Math.round(width));
  const panelHeight = Math.max(2, Math.round(height));
  const left = Math.round(x - panelWidth / 2);
  const top = Math.round(y - panelHeight / 2);
  const shadow = scene.add.rectangle(left + panelWidth / 2 + SPACE.shadow, top + panelHeight / 2 + SPACE.shadow, panelWidth, panelHeight, shadowColor, alpha);
  const background = scene.add.rectangle(left + panelWidth / 2, top + panelHeight / 2, panelWidth, panelHeight, fill, alpha)
    .setStrokeStyle(SPACE.border, COLORS.border, 1);
  background.setData("panelShadow", shadow);
  return background;
}

export function bar(scene: Phaser.Scene, x: number, y: number, width: number, height: number, color: number): Phaser.GameObjects.Rectangle {
  const barWidth = Math.max(1, Math.round(width));
  const barHeight = Math.max(1, Math.round(height));
  const top = Math.round(y - barHeight / 2);
  return scene.add.rectangle(Math.round(x), top + barHeight / 2, barWidth, barHeight, color).setOrigin(0, 0.5);
}

export function meter(scene: Phaser.Scene, x: number, y: number, width: number, height: number, color: number): Phaser.GameObjects.Rectangle {
  const meterWidth = Math.max(4, Math.round(width));
  const meterHeight = Math.max(5, Math.round(height));
  const left = Math.round(x);
  const top = Math.round(y - meterHeight / 2);
  const frame = scene.add.rectangle(left + meterWidth / 2, top + meterHeight / 2, meterWidth, meterHeight, COLORS.void)
    .setStrokeStyle(SPACE.border, COLORS.text, 1);
  const fill = scene.add.rectangle(left + SPACE.border, top + meterHeight / 2, meterWidth - SPACE.border * 2, meterHeight - SPACE.border * 2, color)
    .setOrigin(0, 0.5);
  fill.setData("meterWidth", meterWidth - SPACE.border * 2);
  fill.setData("meterFrame", frame);
  return fill;
}

export function setMeter(fill: Phaser.GameObjects.Rectangle, ratio: number): void {
  const width = Number(fill.getData("meterWidth") ?? fill.width);
  fill.setSize(Math.max(0, Math.round(width * Phaser.Math.Clamp(ratio, 0, 1))), fill.height);
}

export function portrait(scene: Phaser.Scene, x: number, y: number, texture: string, scale = 1): Phaser.GameObjects.Image {
  return scene.add.image(Math.round(x), Math.round(y), texture)
    .setCrop(4, 2, 32, 36)
    .setScale(Math.max(1, Math.round(scale)));
}

export function brandLogo(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Image {
  return scene.add.image(Math.round(x), Math.round(y), "brand-logo").setOrigin(0.5, 0);
}

export function brandMask(scene: Phaser.Scene, x: number, y: number, scale = 1): Phaser.GameObjects.Image {
  return scene.add.image(Math.round(x), Math.round(y), "brand-mask")
    .setOrigin(0.5, 0.5)
    .setScale(Math.max(1, Math.round(scale)));
}

export function header(scene: Phaser.Scene, value: string, x = 12, y = 8, color: number = COLORS.gold): UiText {
  scene.add.rectangle(x, y + 12, 4, 24, color);
  return text(scene, x + 12, y, value, TYPE.heading, color);
}

export function button(scene: Phaser.Scene, x: number, y: number, width: number, height: number, value: string, onPress: () => void, color: number = COLORS.arc, selected = false): UiButton {
  const background = panel(scene, x, y, width, height, selected ? COLORS.alien : COLORS.panel, 1, selected ? COLORS.impact : COLORS.line);
  const label = text(scene, x, y, value, TYPE.label, selected ? COLORS.void : COLORS.text).setOrigin(0.5, 0.5);
  const apply = (hovered: boolean): void => {
    background.setFillStyle(selected ? COLORS.alien : hovered ? COLORS.panelLight : COLORS.panel, 1)
      .setStrokeStyle(SPACE.border, selected ? COLORS.void : hovered ? color : COLORS.text, 1);
    label.setColor(selected ? COLORS.void : hovered ? color : COLORS.text);
  };
  const activate = (): void => {
    apply(true);
    onPress();
  };
  for (const item of [background, label]) {
    item.setInteractive({ useHandCursor: true });
    item.on("pointerover", () => apply(true));
    item.on("pointerout", () => apply(false));
    item.on("pointerdown", activate);
  }
  apply(false);
  return { background, label, shadow: background.getData("panelShadow") as Phaser.GameObjects.Rectangle };
}

export function setHover(item: UiText, selected: boolean, color: number = COLORS.alien): void {
  item.setColor(selected ? color : COLORS.text);
}

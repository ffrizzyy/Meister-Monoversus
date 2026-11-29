import Phaser from "phaser";
import { COLORS, FONT } from "./theme";

export function text(scene: Phaser.Scene, x: number, y: number, value: string, size = 8, color: number = COLORS.text): Phaser.GameObjects.Text {
  return scene.add.text(x, y, value, { fontFamily: FONT, fontSize: `${size}px`, color: `#${color.toString(16).padStart(6, "0")}` }).setResolution(2);
}

export function panel(scene: Phaser.Scene, x: number, y: number, width: number, height: number, fill: number = COLORS.panel, alpha = 0.96): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, width, height, fill, alpha).setStrokeStyle(1, COLORS.border, 0.8);
}

export function bar(scene: Phaser.Scene, x: number, y: number, width: number, height: number, color: number): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, width, height, color).setOrigin(0, 0.5);
}

export function setHover(item: Phaser.GameObjects.Text, selected: boolean): void {
  item.setColor(selected ? "#f6c85f" : "#f4f1de");
  if (selected) item.setScale(1.08);
  else item.setScale(1);
}

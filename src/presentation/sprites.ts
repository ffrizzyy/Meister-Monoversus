import Phaser from "phaser";
import { FIGHTERS } from "../data/fighters";
import { ENEMIES } from "../data/enemies";
import { BOSSES } from "../data/bosses";
import { ENVIRONMENTS } from "../data/stages";

function texture(scene: Phaser.Scene, key: string, width: number, height: number, draw: (graphics: Phaser.GameObjects.Graphics) => void): void {
  if (scene.textures.exists(key)) return;
  const graphics = scene.add.graphics();
  draw(graphics);
  graphics.generateTexture(key, width, height);
  graphics.destroy();
}

export function createGameTextures(scene: Phaser.Scene): void {
  for (const fighter of FIGHTERS) {
    const { primary, secondary, skin, accent } = fighter.palette;
    const heavy = fighter.archetype === "tank";
    const slim = fighter.archetype === "speedster" || fighter.archetype === "marksman";
    const bodyWidth = heavy ? 18 : slim ? 10 : 14;
    const draw = (graphics: Phaser.GameObjects.Graphics, attacking: boolean, hit: boolean): void => {
      const body = hit ? 0xffffff : primary;
      graphics.fillStyle(secondary);
      graphics.fillRect(8, 13, bodyWidth, 15);
      graphics.fillStyle(body);
      graphics.fillRect(7, 14, bodyWidth - 2, 11);
      graphics.fillStyle(skin);
      graphics.fillRect(10, 5, 12, 9);
      graphics.fillStyle(secondary);
      graphics.fillRect(9, 4, 13, 4);
      graphics.fillStyle(accent);
      graphics.fillRect(13, 8, 5, 2);
      graphics.fillStyle(secondary);
      graphics.fillRect(8, 27, 6, 10);
      graphics.fillRect(18, 27, 6, 10);
      graphics.fillStyle(accent);
      graphics.fillRect(7, 35, 8, 3);
      graphics.fillRect(18, 35, 8, 3);
      graphics.fillStyle(body);
      if (attacking) graphics.fillRect(21, 17, 12, 5);
      else graphics.fillRect(6, 17, 5, 10);
      graphics.fillStyle(accent);
      if (fighter.archetype === "gunner" || fighter.archetype === "marksman" || fighter.archetype === "engineer") {
        graphics.fillRect(attacking ? 27 : 20, 18, attacking ? 8 : 12, 4);
      }
      if (fighter.archetype === "pyro") graphics.fillStyle(0xffb347).fillRect(attacking ? 29 : 22, 17, 7, 6);
      if (fighter.archetype === "martial") graphics.fillStyle(accent).fillRect(6, 22, 20, 3);
    };
    texture(scene, `${fighter.id}-idle`, 40, 40, (graphics) => draw(graphics, false, false));
    texture(scene, `${fighter.id}-attack`, 40, 40, (graphics) => draw(graphics, true, false));
    texture(scene, `${fighter.id}-hit`, 40, 40, (graphics) => draw(graphics, false, true));
  }

  for (const enemy of ENEMIES) {
    const draw = (graphics: Phaser.GameObjects.Graphics): void => {
      graphics.fillStyle(enemy.accent);
      graphics.fillRect(5, 10, 18, 16);
      graphics.fillStyle(enemy.color);
      graphics.fillRect(7, 8, 14, 12);
      graphics.fillRect(3, 14, 5, 8);
      graphics.fillRect(20, 14, 5, 8);
      graphics.fillStyle(0x101524);
      graphics.fillRect(9, 11, 3, 3);
      graphics.fillRect(17, 11, 3, 3);
      graphics.fillStyle(enemy.accent);
      graphics.fillRect(7, 25, 5, 5);
      graphics.fillRect(17, 25, 5, 5);
      if (enemy.behavior === "elite" || enemy.behavior === "exploder") graphics.fillStyle(enemy.color).fillCircle(14, 17, 5);
    };
    texture(scene, `enemy-${enemy.id}`, 28, 32, draw);
  }

  for (const boss of BOSSES) {
    texture(scene, `boss-${boss.id}`, 56, 64, (graphics) => {
      graphics.fillStyle(boss.accent);
      graphics.fillRect(10, 18, 36, 32);
      graphics.fillStyle(boss.color);
      graphics.fillRect(13, 14, 30, 26);
      graphics.fillRect(7, 24, 9, 18);
      graphics.fillRect(41, 24, 9, 18);
      graphics.fillStyle(0x101524);
      graphics.fillRect(17, 23, 7, 5);
      graphics.fillRect(33, 23, 7, 5);
      graphics.fillStyle(boss.accent);
      graphics.fillRect(13, 49, 12, 11);
      graphics.fillRect(32, 49, 12, 11);
      graphics.fillRect(19, 10, 18, 6);
    });
  }

  for (const environment of ENVIRONMENTS) {
    texture(scene, `${environment.id}-far`, 384, 216, (graphics) => {
      graphics.fillStyle(environment.sky).fillRect(0, 0, 384, 216);
      graphics.fillStyle(environment.far);
      if (environment.id === "city") {
        for (let index = 0; index < 12; index += 1) {
          const height = 35 + (index * 29) % 80;
          graphics.fillRect(index * 34, 150 - height, 27, height);
          graphics.fillStyle(environment.fog, 0.25).fillRect(index * 34 + 5, 155 - height, 3, 4);
          graphics.fillStyle(environment.far);
        }
      } else if (environment.id === "jungle") {
        for (let index = 0; index < 14; index += 1) graphics.fillTriangle(index * 30, 170, index * 30 + 18, 55 + (index % 4) * 16, index * 30 + 38, 170);
      } else if (environment.id === "hive") {
        for (let index = 0; index < 9; index += 1) graphics.fillEllipse(index * 48, 130, 46, 120 + (index % 3) * 25);
      } else {
        for (let index = 0; index < 10; index += 1) graphics.fillRect(index * 42, 45 + (index % 3) * 20, 24, 140);
      }
    });
    texture(scene, `${environment.id}-mid`, 384, 216, (graphics) => {
      graphics.fillStyle(environment.mid);
      if (environment.id === "city") {
        graphics.fillRect(0, 157, 384, 59);
        for (let index = 0; index < 8; index += 1) graphics.fillRect(index * 52, 130 + (index % 2) * 10, 36, 60);
      } else if (environment.id === "jungle") {
        for (let index = 0; index < 16; index += 1) graphics.fillRect(index * 27, 115 + (index % 5) * 9, 8, 90);
        graphics.fillStyle(environment.fog, 0.25).fillRect(0, 160, 384, 56);
      } else if (environment.id === "hive") {
        for (let index = 0; index < 7; index += 1) graphics.fillEllipse(index * 62, 170, 54, 92);
      } else {
        graphics.fillRect(0, 148, 384, 68);
        for (let index = 0; index < 9; index += 1) graphics.fillStyle(environment.fog, 0.35).fillRect(index * 46, 158, 22, 3);
      }
    });
    texture(scene, `${environment.id}-ground`, 384, 216, (graphics) => {
      graphics.fillStyle(environment.ground).fillRect(0, 182, 384, 34);
      graphics.fillStyle(environment.fog, 0.35).fillRect(0, 182, 384, 3);
      for (let index = 0; index < 24; index += 1) graphics.fillRect(index * 17, 190 + (index % 3) * 6, 9, 2);
    });
  }
}

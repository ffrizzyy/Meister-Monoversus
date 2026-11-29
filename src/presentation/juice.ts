import Phaser from "phaser";
import { FixedPool } from "../core/pool";
import { snapTextCoordinate } from "../core/constants";
import { COLORS } from "../ui/theme";
import { text, type UiText } from "../ui/helpers";

interface Particle {
  view: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface DamageNumber {
  view: UiText;
  x: number;
  y: number;
  life: number;
}

export class Juice {
  private readonly particles: FixedPool<Particle>;
  private readonly numbers: FixedPool<DamageNumber>;
  private readonly allParticles: Particle[] = [];
  private readonly allNumbers: DamageNumber[] = [];
  shakeEnabled = true;

  constructor(private readonly scene: Phaser.Scene) {
    this.particles = new FixedPool(200, () => {
      const particle = { view: scene.add.rectangle(0, 0, 2, 2, 0xffffff).setVisible(false).setDepth(80), vx: 0, vy: 0, life: 0, maxLife: 1 };
      this.allParticles.push(particle);
      return particle;
    }, (particle) => {
      particle.life = 0;
      particle.view.setVisible(false);
    });
    this.numbers = new FixedPool(16, () => {
      const number = { view: text(scene, 0, 0, "", 7, COLORS.white).setOrigin(0.5).setVisible(false).setDepth(90), x: 0, y: 0, life: 0 };
      this.allNumbers.push(number);
      return number;
    }, (number) => {
      number.life = 0;
      number.view.setVisible(false);
    });
  }

  hit(x: number, y: number, color: number, strong = false, damage = 0): void {
    const count = strong ? 10 : 5;
    for (let index = 0; index < count; index += 1) {
      const particle = this.particles.acquire();
      if (!particle) break;
      const angle = (index / count) * Math.PI * 2;
      const speed = (strong ? 70 : 45) + (index % 3) * 13;
      particle.vx = Math.cos(angle) * speed;
      particle.vy = Math.sin(angle) * speed - 20;
      particle.life = strong ? 0.35 : 0.22;
      particle.maxLife = particle.life;
      particle.view.setPosition(Math.round(x), Math.round(y)).setFillStyle(color).setSize(strong ? 3 : 2, strong ? 3 : 2).setVisible(true).setAlpha(1);
    }
    if (this.shakeEnabled) this.scene.cameras.main.shake(strong ? 110 : 55, strong ? 0.006 : 0.0025);
    if (damage > 0) this.damageNumber(x, y - 12, damage);
  }

  damageNumber(x: number, y: number, damage: number): void {
    const number = this.numbers.acquire();
    if (!number) return;
    number.life = 0.65;
    number.x = snapTextCoordinate(x);
    number.y = snapTextCoordinate(y);
    number.view.setText(String(damage)).setPosition(number.x, number.y).setColor(COLORS.cash).setVisible(true).setAlpha(1);
  }

  update(deltaSeconds: number): void {
    for (const particle of this.allParticles) {
      if (particle.life <= 0) continue;
      particle.life -= deltaSeconds;
      particle.vy += 180 * deltaSeconds;
      particle.view.x += particle.vx * deltaSeconds;
      particle.view.y += particle.vy * deltaSeconds;
      particle.view.setAlpha(Math.max(0, particle.life / particle.maxLife));
      if (particle.life <= 0) this.particles.release(particle);
    }
    for (const number of this.allNumbers) {
      if (number.life <= 0) continue;
      number.life -= deltaSeconds;
      number.y -= 18 * deltaSeconds;
      number.view.setPosition(number.x, snapTextCoordinate(number.y));
      number.view.setAlpha(Math.max(0, number.life / 0.65));
      if (number.life <= 0) this.numbers.release(number);
    }
  }
}
